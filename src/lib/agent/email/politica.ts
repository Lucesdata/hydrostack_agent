import { createHash } from "node:crypto";
import type { TipoCorreo } from "./tipos";

/**
 * Reglas del piloto de correo. Puras y fail-closed: cualquier duda bloquea el
 * envío. No hay rama que envíe «por defecto».
 */

const DOMINIOS_PUBLICOS = new Set([
  "gmail.com",
  "hotmail.com",
  "hotmail.es",
  "outlook.com",
  "outlook.es",
  "live.com",
  "yahoo.com",
  "yahoo.es",
  "icloud.com",
]);

/** Buzones de función: no identifican a una persona. */
const BUZON_GENERICO =
  /^(info|contacto|contact|comercial|ventas|licitaciones?|contratacion|contratos|gerencia|administracion|admin|proyectos|recepcion|correspondencia|notificaciones|ingenieria|propuestas|secretaria|oficina|empresa|servicios?|consultoria|interventoria|presupuestos)([._-]?\w*)?$/;

const FORMA_CORREO = /^[^\s@<>()",;]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i;

/**
 * Un correo que puede identificar a una persona (juan.perez@…, una cuenta de
 * Gmail) es un dato personal (Ley 1581): el piloto no le escribe sin revisión.
 */
export function clasificarCorreo(correo: string | null | undefined): TipoCorreo {
  const c = (correo ?? "").trim().toLowerCase();
  if (!FORMA_CORREO.test(c)) return "invalido";
  const [local, dominio] = c.split("@");
  if (DOMINIOS_PUBLICOS.has(dominio)) return "dominio_publico";
  return BUZON_GENERICO.test(local) ? "generico" : "posible_personal";
}

/** Huella del contenido exacto: la aprobación vale solo para este texto y este destinatario. */
export function hashMensaje(
  destinatario: string,
  asunto: string,
  texto: string,
  imagenes: { contenido: Buffer }[] = []
): string {
  const h = createHash("sha256").update(
    `${destinatario.trim().toLowerCase()}\n${asunto}\n${texto}`
  );
  // La imagen también se aprueba: otra captura exige otra aprobación.
  for (const i of imagenes)
    h.update("\n").update(createHash("sha256").update(i.contenido).digest());
  return h.digest("hex");
}

/** Clave de idempotencia: un mismo mensaje no sale dos veces, aunque se reintente. */
export function claveIdempotencia(
  procesoId: string,
  nit: string,
  finalidad: string,
  hash: string
): string {
  return createHash("sha256")
    .update(`${procesoId}|${nit}|${finalidad}|${hash}`)
    .digest("hex")
    .slice(0, 48);
}

/**
 * Cierre de la fuente (`2026-12-14T10:00:00.000`, sin zona) como instante.
 * SECOP II publica en hora legal de Colombia (UTC−5, sin horario de verano).
 * Si solo hay fecha, se toma el final de ese día en Colombia: nunca se inventa
 * una hora más temprana que la real.
 */
export function cierreComoInstante(valor: string | null | undefined): Date | null {
  if (!valor) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(valor.trim());
  if (!m) return null;
  const [, a, mes, d, h, min, s] = m;
  if (h === undefined) {
    return new Date(Date.UTC(+a, +mes - 1, +d, 23 + 5, 59, 59)); // 23:59:59 COT
  }
  return new Date(Date.UTC(+a, +mes - 1, +d, +h + 5, +min, s ? +s : 0));
}

const FORMAS_SOCIETARIAS = new Set([
  "SAS",
  "SA",
  "S",
  "A",
  "LTDA",
  "BIC",
  "ESP",
  "ZOMAC",
  "EU",
  "SCA",
  "CIA",
  "Y",
  "DE",
]);

/**
 * Misma razón social salvo forma societaria, tildes y puntuación
 * («CONCEP S.A.S.» = «Concep SAS»). Un nombre distinto con el mismo NIT puede ser un
 * cambio de razón social: no se fusiona a ciegas, se revisa (SPEC v0.4 §6.1).
 */
export function mismaRazonSocial(a: string, b: string): boolean {
  const norm = (x: string) =>
    x
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toUpperCase()
      .replace(/&/g, " Y ")
      .replace(/\bS\s*\.?\s*A\s*\.?\s*S\b\.?/g, " SAS ")
      .replace(/[^A-Z0-9]+/g, " ")
      .split(" ")
      .filter((t) => t && !FORMAS_SOCIETARIAS.has(t))
      .join(" ");
  const na = norm(a);
  return na !== "" && na === norm(b);
}

export interface CondicionesEnvio {
  banderaActiva: boolean;
  hashAprobado: string | null;
  hashActual: string;
  estadoApertura: string;
  cierreFuente: string | null;
  ahora: Date;
  suprimido: boolean;
  yaEnviado: boolean;
  envioAmbiguo: boolean;
  tipoCorreo: TipoCorreo;
  personalRevisado: boolean;
  /** La razón social del registro coincide con la de los contratos citados. */
  identidadCoincide: boolean;
  identidadRevisada: boolean;
}

export type ResultadoPolitica = { ok: true; motivo?: undefined } | { ok: false; motivo: string };

/** Margen mínimo: no se ofrece un proceso que cierra en menos de 48 h. */
export const MARGEN_MINIMO_MS = 48 * 3600 * 1000;

export function puedeEnviar(c: CondicionesEnvio): ResultadoPolitica {
  if (!c.banderaActiva) return { ok: false, motivo: "AQ_AGENT_EMAIL_ENABLED no es 1" };
  if (!c.hashAprobado) return { ok: false, motivo: "sin aprobación humana" };
  if (c.hashAprobado !== c.hashActual)
    return { ok: false, motivo: "la aprobación es de otro contenido: volver a revisar" };
  if (c.suprimido) return { ok: false, motivo: "destinatario dado de baja" };
  if (c.yaEnviado) return { ok: false, motivo: "ya enviado (idempotencia)" };
  if (c.envioAmbiguo)
    return { ok: false, motivo: "envío anterior ambiguo: reconciliar en Resend antes de repetir" };
  if (c.tipoCorreo === "invalido") return { ok: false, motivo: "correo inválido" };
  if (c.tipoCorreo !== "generico" && !c.personalRevisado)
    return {
      ok: false,
      motivo: "el correo puede identificar a una persona: requiere revisión (--personal-revisado)",
    };
  if (!c.identidadCoincide && !c.identidadRevisada)
    return {
      ok: false,
      motivo:
        "la razón social del registro no coincide con la de los contratos: posible cambio de nombre, requiere revisión (--identidad-revisada)",
    };
  if (c.estadoApertura !== "Abierto") return { ok: false, motivo: "el proceso ya no está abierto" };
  const cierre = cierreComoInstante(c.cierreFuente);
  if (!cierre) return { ok: false, motivo: "sin fecha de cierre verificable" };
  if (cierre.getTime() - c.ahora.getTime() < MARGEN_MINIMO_MS)
    return { ok: false, motivo: "cierra en menos de 48 h" };
  return { ok: true };
}

/** Fila mínima del registro de envíos que necesita la regla del recordatorio. */
export interface EnvioRegistrado {
  procesoId: string;
  nit: string;
  finalidad: string;
  estado: string;
  en: string;
  prueba?: boolean;
}

/** Días mínimos entre el primer correo y el recordatorio. */
export const DIAS_ANTES_DE_RECORDAR = 3;

/**
 * Un recordatorio, y solo uno, por empresa y proceso, a quien ya recibió el
 * primer correo real hace al menos {@link DIAS_ANTES_DE_RECORDAR} días. Que la
 * empresa no haya respondido lo comprueba el operador en el buzón.
 */
export function puedeRecordar(
  registro: EnvioRegistrado[],
  procesoId: string,
  nit: string,
  ahora: Date
): ResultadoPolitica {
  const reales = registro.filter(
    (r) => r.procesoId === procesoId && r.nit === nit && r.estado === "enviado" && !r.prueba
  );
  const inicial = reales
    .filter((r) => r.finalidad === "inicial")
    .sort((a, b) => a.en.localeCompare(b.en))[0];
  if (!inicial) return { ok: false, motivo: "no consta el primer correo real a esta empresa" };
  if (reales.some((r) => r.finalidad === "recordatorio"))
    return { ok: false, motivo: "ya se le envió el recordatorio de este proceso" };
  const dias = (ahora.getTime() - new Date(inicial.en).getTime()) / 86400000;
  if (dias < DIAS_ANTES_DE_RECORDAR)
    return {
      ok: false,
      motivo: `el primer correo salió hace ${dias.toFixed(1)} días; esperar ${DIAS_ANTES_DE_RECORDAR}`,
    };
  return { ok: true };
}
