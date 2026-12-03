/**
 * Piloto de correo del agente (docs/agent/correo-piloto.md). Lo opera una persona.
 *
 *   npm run agente:correo -- preparar  --proceso CO1.REQ.11443426 --nits 800176931,800190821
 *   npm run agente:correo -- responder --proceso CO1.REQ.11443426 --nit 800190821 --clave PTAP
 *   npm run agente:correo -- enviar    --borrador <archivo> --aprobar <hash> [--personal-revisado] [--identidad-revisada]
 *   npm run agente:correo -- recordar  --proceso CO1.REQ.11443426 --nits 800176931,800190821
 *   npm run agente:correo -- baja      --correo comercial@empresa.com
 *
 * Prueba: `preparar` o `responder` con `--prueba tu@correo.com` arma el mismo mensaje
 * de la empresa pero lo dirige a ese correo, con «[PRUEBA]» en el asunto.
 *   npm run agente:correo -- estado
 *
 * `preparar` y `responder` solo leen datos abiertos y escriben borradores en
 * `.local/agente/` (fuera de git: llevan el correo del destinatario). `enviar`
 * vuelve a leer SECOP, reconstruye el mensaje y solo envía si el hash coincide con
 * el aprobado, la bandera AQ_AGENT_EMAIL_ENABLED=1 está puesta, el proceso sigue
 * abierto con 48 h de margen, el destinatario no se dio de baja y no se envió antes.
 *
 * Interino hasta AG-02: el registro de envíos y de bajas es un archivo local. Un
 * solo operador, una sola máquina.
 */
import "./_env";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  leerAntecedentes,
  leerCompetidores,
  leerContactoEmpresa,
  leerProceso,
  prioridadDeObjeto,
} from "@/src/lib/agent/email/secop-abierto";
import {
  construirPrimerCorreo,
  construirRecordatorio,
  construirRespuestaInteres,
  type CapturaFicha,
} from "@/src/lib/agent/email/mensajes";
import {
  claveIdempotencia,
  clasificarCorreo,
  hashMensaje,
  mismaRazonSocial,
  puedeEnviar,
  puedeRecordar,
} from "@/src/lib/agent/email/politica";
import { enviarCorreoAgente } from "@/src/lib/agent/email/enviar";
import type { MensajeCorreo } from "@/src/lib/agent/email/tipos";

const DIR = path.resolve(".local/agente");
const BORRADORES = path.join(DIR, "borradores");
const REGISTRO = path.join(DIR, "envios.jsonl");
const BAJAS = path.join(DIR, "bajas.txt");
/** Capturas de la Ficha Viva por proceso: `<id>.jpg` y `<id>.json` con la fecha. */
const CAPTURAS = path.resolve("docs/agent/capturas");

function leerCaptura(procesoId: string): CapturaFicha | undefined {
  const jpg = path.join(CAPTURAS, `${procesoId}.jpg`);
  const meta = path.join(CAPTURAS, `${procesoId}.json`);
  if (!existsSync(jpg) || !existsSync(meta)) return undefined;
  const { fecha } = JSON.parse(readFileSync(meta, "utf8")) as { fecha?: string };
  if (!fecha) return undefined;
  return { contenido: readFileSync(jpg), fecha };
}
/** Competidores: contratos firmados desde esta fecha. */
const DESDE_COMPETIDORES = "2022-01-01";

type Finalidad = "inicial" | "respuesta" | "recordatorio";
interface Borrador {
  finalidad: Finalidad;
  procesoId: string;
  nit: string;
  clave?: string;
  /** Si existe, el mensaje va a esta dirección (la del operador) y no a la empresa. */
  pruebaPara?: string;
  destinatario: string;
  hash: string;
  preparadoEn: string;
}
interface RegistroEnvio {
  clave: string;
  estado: "enviado" | "rechazado" | "ambiguo";
  procesoId: string;
  nit: string;
  finalidad: Finalidad;
  /** Envío de prueba al operador: no cuenta como contacto con la empresa. */
  prueba?: boolean;
  idProveedor?: string;
  error?: string;
  en: string;
}

function args(): Record<string, string | true> {
  const a: Record<string, string | true> = {};
  const v = process.argv.slice(3);
  for (let i = 0; i < v.length; i++) {
    if (!v[i].startsWith("--")) continue;
    const k = v[i].slice(2);
    a[k] = v[i + 1] && !v[i + 1].startsWith("--") ? v[++i] : true;
  }
  return a;
}
const req = (a: Record<string, string | true>, k: string): string => {
  const v = a[k];
  if (typeof v !== "string" || !v) throw new Error(`Falta --${k}`);
  return v;
};
const huellaCorreo = (c: string) =>
  createHash("sha256").update(c.trim().toLowerCase()).digest("hex");

function leerRegistro(): RegistroEnvio[] {
  if (!existsSync(REGISTRO)) return [];
  return readFileSync(REGISTRO, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l) as RegistroEnvio);
}
function suprimido(correo: string): boolean {
  return (
    existsSync(BAJAS) && readFileSync(BAJAS, "utf8").split("\n").includes(huellaCorreo(correo))
  );
}

/** Construye el mensaje con datos frescos. Lo usan preparar, responder y enviar. */
async function construir(
  finalidad: Finalidad,
  procesoId: string,
  nit: string,
  clave?: string,
  pruebaPara?: string
): Promise<{
  m: MensajeCorreo;
  destinatario: string;
  tipoCorreo: string;
  proceso: Awaited<ReturnType<typeof leerProceso>>;
  identidadCoincide: boolean;
  nombresEnContratos: string[];
}> {
  const proceso = await leerProceso(procesoId);
  const empresa = await leerContactoEmpresa(nit);
  if (!empresa) throw new Error("sin correo de la empresa en SECOP II");
  if (empresa.tipoCorreo === "invalido")
    throw new Error("el correo registrado en SECOP II no es una dirección válida");
  const antecedentes = await leerAntecedentes(
    nit,
    proceso.tipoContrato,
    prioridadDeObjeto(proceso.objeto)
  );
  const nombresEnContratos = [
    ...new Set(
      antecedentes
        .slice(0, 3)
        .map((a) => a.nombreProveedor ?? "")
        .filter(Boolean)
    ),
  ];
  const identidadCoincide = nombresEnContratos.every((n) =>
    mismaRazonSocial(n, empresa.razonSocial)
  );
  let m: MensajeCorreo;
  if (finalidad === "inicial") {
    m = construirPrimerCorreo(proceso, empresa, antecedentes, leerCaptura(procesoId));
  } else if (finalidad === "recordatorio") {
    m = construirRecordatorio(proceso, empresa);
  } else {
    if (!clave)
      throw new Error("Falta --clave (palabra del objeto para buscar competidores, p. ej. PTAP)");
    const competidores = await leerCompetidores(proceso.tipoContrato, clave, DESDE_COMPETIDORES);
    m = construirRespuestaInteres(
      proceso,
      empresa,
      competidores,
      Number(DESDE_COMPETIDORES.slice(0, 4))
    );
  }
  if (pruebaPara) {
    if (clasificarCorreo(pruebaPara) === "invalido")
      throw new Error("--prueba no es una dirección válida");
    m = { ...m, asunto: `[PRUEBA] ${m.asunto}` };
  }
  return {
    m,
    destinatario: pruebaPara ?? empresa.correo,
    tipoCorreo: pruebaPara ? "prueba" : empresa.tipoCorreo,
    proceso,
    identidadCoincide,
    nombresEnContratos,
  };
}

function guardarBorrador(b: Borrador, m: MensajeCorreo, tipoCorreo: string, aviso: string): string {
  mkdirSync(BORRADORES, { recursive: true });
  const base = path.join(
    BORRADORES,
    `${b.procesoId}__${b.nit}__${b.finalidad}${b.pruebaPara ? "__prueba" : ""}`
  );
  writeFileSync(`${base}.json`, JSON.stringify(b, null, 2));
  writeFileSync(
    `${base}.txt`,
    `Para: ${b.destinatario} (${tipoCorreo})\n${aviso}Asunto: ${m.asunto}\n\n${m.texto}\n`
  );
  // Vista previa: la imagen `cid:` se copia al lado para que el navegador la muestre.
  let html = m.html;
  for (const i of m.imagenes ?? []) {
    writeFileSync(`${base}.${i.filename}`, i.contenido);
    html = html.replace(`cid:${i.contentId}`, path.basename(`${base}.${i.filename}`));
  }
  writeFileSync(`${base}.html`, html);
  return `${base}.json`;
}

async function preparar(
  finalidad: Finalidad,
  procesoId: string,
  nits: string[],
  clave?: string,
  pruebaPara?: string
) {
  for (const nit of nits) {
    try {
      const { m, destinatario, tipoCorreo, identidadCoincide, nombresEnContratos } =
        await construir(finalidad, procesoId, nit, clave, pruebaPara);
      const conCaptura =
        finalidad !== "inicial" || m.imagenes?.length
          ? ""
          : "SIN CAPTURA de la ficha (falta docs/agent/capturas/<id>.jpg)\n";
      const aviso =
        conCaptura +
        (identidadCoincide
          ? ""
          : `REVISAR IDENTIDAD: los contratos citados figuran como «${nombresEnContratos.join("», «")}»\n`);
      const hash = hashMensaje(destinatario, m.asunto, m.texto, m.imagenes);
      const archivo = guardarBorrador(
        {
          finalidad,
          procesoId,
          nit,
          clave,
          pruebaPara,
          destinatario,
          hash,
          preparadoEn: new Date().toISOString(),
        },
        m,
        tipoCorreo,
        aviso
      );
      console.log(
        `\n${nit} · ${tipoCorreo}${identidadCoincide ? "" : " · REVISAR IDENTIDAD"}\n  revisar: ${archivo.replace(/\.json$/, ".txt")}`
      );
      console.log(
        `  aprobar: npm run agente:correo -- enviar --borrador ${archivo} --aprobar ${hash}`
      );
    } catch (e) {
      console.error(`${nit}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
}

async function enviar(
  archivo: string,
  aprobado: string,
  personalRevisado: boolean,
  identidadRevisada: boolean
) {
  const b = JSON.parse(readFileSync(archivo, "utf8")) as Borrador;
  const { m, destinatario, tipoCorreo, proceso, identidadCoincide } = await construir(
    b.finalidad,
    b.procesoId,
    b.nit,
    b.clave,
    b.pruebaPara
  );
  const hashActual = hashMensaje(destinatario, m.asunto, m.texto, m.imagenes);
  const clave = claveIdempotencia(
    b.procesoId,
    b.nit,
    b.pruebaPara ? `${b.finalidad}-prueba` : b.finalidad,
    hashActual
  );
  const previos = leerRegistro().filter((r) => r.clave === clave);
  const veredicto = puedeEnviar({
    banderaActiva: process.env.AQ_AGENT_EMAIL_ENABLED === "1",
    hashAprobado: aprobado,
    hashActual,
    estadoApertura: proceso.estadoApertura,
    cierreFuente: proceso.cierreFuente,
    ahora: new Date(),
    suprimido: suprimido(destinatario),
    yaEnviado: previos.some((r) => r.estado === "enviado"),
    envioAmbiguo: previos.some((r) => r.estado === "ambiguo"),
    // En una prueba el destinatario es el propio operador: no hay dato personal de terceros.
    tipoCorreo: (b.pruebaPara ? "generico" : tipoCorreo) as never,
    personalRevisado,
    identidadCoincide,
    identidadRevisada,
  });
  const recordar =
    b.finalidad === "recordatorio" && !b.pruebaPara
      ? puedeRecordar(leerRegistro(), b.procesoId, b.nit, new Date())
      : { ok: true as const };
  if (!veredicto.ok || !recordar.ok) {
    console.error(`BLOQUEADO: ${veredicto.motivo ?? recordar.motivo}`);
    process.exitCode = 2;
    return;
  }
  const r = await enviarCorreoAgente(destinatario, m, clave);
  const fila: RegistroEnvio = {
    clave,
    estado: r.estado,
    procesoId: b.procesoId,
    nit: b.nit,
    finalidad: b.finalidad,
    ...(b.pruebaPara ? { prueba: true } : {}),
    ...(r.estado === "enviado" ? { idProveedor: r.idProveedor } : { error: r.error }),
    en: new Date().toISOString(),
  };
  mkdirSync(DIR, { recursive: true });
  appendFileSync(REGISTRO, JSON.stringify(fila) + "\n");
  console.log(
    `${r.estado.toUpperCase()}${r.estado === "enviado" ? ` · id ${r.idProveedor}` : ` · ${r.error}`}`
  );
  if (r.estado !== "enviado") process.exitCode = 1;
}

async function main() {
  const cmd = process.argv[2];
  const a = args();
  if (cmd === "preparar")
    return preparar(
      "inicial",
      req(a, "proceso"),
      req(a, "nits")
        .split(",")
        .map((x) => x.trim()),
      undefined,
      typeof a.prueba === "string" ? a.prueba : undefined
    );
  if (cmd === "recordar")
    return preparar(
      "recordatorio",
      req(a, "proceso"),
      req(a, "nits")
        .split(",")
        .map((x) => x.trim()),
      undefined,
      typeof a.prueba === "string" ? a.prueba : undefined
    );
  if (cmd === "responder")
    return preparar(
      "respuesta",
      req(a, "proceso"),
      [req(a, "nit")],
      req(a, "clave"),
      typeof a.prueba === "string" ? a.prueba : undefined
    );
  if (cmd === "enviar")
    return enviar(
      req(a, "borrador"),
      req(a, "aprobar"),
      a["personal-revisado"] === true,
      a["identidad-revisada"] === true
    );
  if (cmd === "baja") {
    mkdirSync(DIR, { recursive: true });
    appendFileSync(BAJAS, huellaCorreo(req(a, "correo")) + "\n");
    return console.log("Baja registrada.");
  }
  if (cmd === "estado") {
    for (const r of leerRegistro())
      console.log(`${r.en}  ${r.estado.padEnd(9)} ${r.procesoId} ${r.nit} ${r.finalidad}`);
    return;
  }
  console.error("Uso: preparar | responder | enviar | baja | estado (ver cabecera del script)");
  process.exitCode = 1;
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
