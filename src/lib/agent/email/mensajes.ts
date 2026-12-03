import type {
  AntecedenteCorreo,
  CompetidorHistorico,
  EmpresaCorreo,
  MensajeCorreo,
  ProcesoCorreo,
} from "./tipos";
import { fraseLegible, nombrePropio, sinAlcancesDeInterventoria } from "./texto";

/**
 * Plantillas del piloto de correo. Puras: el mismo dato da el mismo texto, y
 * por eso el hash de aprobación es estable. Reglas (SPEC v0.4 §11.1):
 * - cada afirmación sale del dato que se pasa; nada se rellena;
 * - sin porcentajes de afinidad y sin prometer adjudicación;
 * - identidad de AquaLicita, gratuidad y cómo darse de baja en todos los mensajes.
 */

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

export function formatoCop(valor: string | null): string | null {
  if (!valor) return null;
  const entero = valor.split(".")[0].replace(/\D/g, "");
  if (!entero || /^0+$/.test(entero)) return null;
  return `${entero.replace(/\B(?=(\d{3})+(?!\d))/g, ".")} COP`;
}

/** «14 de diciembre de 2026, 10:00» desde el valor de la fuente, sin conversión de zona. */
export function formatoCierre(valor: string | null): string | null {
  if (!valor) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(valor);
  if (!m) return null;
  const [, a, mes, d, h, min] = m;
  const fecha = `${+d} de ${MESES[+mes - 1]} de ${a}`;
  return h === undefined ? fecha : `${fecha}, ${h}:${min}`;
}

function escapar(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function aHtml(texto: string, insertar?: { antesDe: string; html: string }): string {
  const parrafos = texto.split(/\n{2,}/).map((p) => {
    const conEnlaces = escapar(p).replace(/(https:\/\/[^\s<]+)/g, (u) => `<a href="${u}">${u}</a>`);
    const html = `<p style="margin:0 0 14px">${conEnlaces.replace(/\n/g, "<br>")}</p>`;
    return insertar && p.startsWith(insertar.antesDe) ? insertar.html + html : html;
  });
  return `<!doctype html><html lang="es"><body style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:15px;line-height:1.5;color:#0f172a;max-width:600px;margin:0 auto;padding:16px">${parrafos.join("")}</body></html>`;
}

/** Identificador de la captura dentro del correo (`cid:`). */
export const CID_CAPTURA = "ficha-viva";

/** Captura de la Ficha Viva que va dentro del correo, enlazada a la ficha. */
export interface CapturaFicha {
  contenido: Buffer;
  /** Día de la captura en Colombia, «1 de diciembre de 2026». */
  fecha: string;
}

function htmlCaptura(p: ProcesoCorreo, c: CapturaFicha): string {
  const alt = escapar(`Ficha Viva del proceso ${p.referencia} en AquaLicita`);
  return (
    `<p style="margin:0 0 6px"><a href="${escapar(p.urlFicha)}">` +
    `<img src="cid:${CID_CAPTURA}" alt="${alt}" width="560" style="display:block;width:100%;max-width:560px;height:auto;border:1px solid #cbd5e1;border-radius:8px"></a></p>` +
    `<p style="margin:0 0 14px;font-size:12px;color:#475569">Vista de la Ficha Viva el ${escapar(c.fecha)}. Pulse la imagen para abrirla; las fechas y el estado pueden cambiar.</p>`
  );
}

export const AVISO_GRATUITO =
  "AquaLicita y su agente son gratuitos: no hay costo ni compromiso. El agente está en etapa de " +
  "entrenamiento y lo estamos afinando con empresas del sector; por eso no cobramos y por eso cada " +
  "mensaje lo revisa una persona antes de enviarse.";

const PIE =
  "AquaLicita · inteligencia de contratación pública de agua y saneamiento en Colombia · https://aqualicita.com\n" +
  "Le escribimos porque su empresa figura en SECOP II con contratos relacionados. Si no desea " +
  "recibir más mensajes, responda BAJA y no volveremos a escribirle.";

function lineaProceso(p: ProcesoCorreo): string {
  const partes = [`${p.modalidad}`];
  const presupuesto = formatoCop(p.presupuestoCop);
  if (presupuesto) partes.push(`presupuesto oficial de ${presupuesto}`);
  if (p.duracion)
    partes.push(`plazo de ${p.duracion.replace("Mes(es)", "meses").replace("día(s)", "días")}`);
  return partes.join(", ");
}

function lineaCierre(p: ProcesoCorreo): string {
  const cierre = formatoCierre(p.cierreFuente);
  return cierre
    ? `Según SECOP II, recibe ofertas hasta el ${cierre} (hora de Colombia; confírmelo en el pliego).`
    : "SECOP II no publica la fecha de cierre; confírmela en el expediente.";
}

/** Recorta en un límite de palabra, con «…» si hace falta. */
export function recortar(texto: string, max: number): string {
  const limpio = texto.trim().replace(/\s+/g, " ");
  if (limpio.length <= max) return limpio;
  const corte = limpio.slice(0, max);
  const espacio = corte.lastIndexOf(" ");
  return `${(espacio > max * 0.6 ? corte.slice(0, espacio) : corte).replace(/[;,.:\s-]+$/, "")}…`;
}

const sinTildes = (x: string) =>
  x
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase();

function lineaAntecedentes(a: AntecedenteCorreo[]): string {
  const items = a.slice(0, 3).map((x) => {
    const entidad = nombrePropio(x.entidad);
    const repetido = x.departamento && sinTildes(entidad).includes(sinTildes(x.departamento));
    const lugar = x.departamento && !repetido ? `, ${x.departamento}` : "";
    const anio = x.anio ? `, ${x.anio}` : "";
    const que = recortar(sinAlcancesDeInterventoria(fraseLegible(x.objeto)), 210);
    return `- ${que} (${entidad}${lugar}${anio}; contrato ${x.idContrato})`;
  });
  return items.join("\n");
}

/** Primer contacto: existe un proceso en el que su empresa podría participar. */
export function construirPrimerCorreo(
  p: ProcesoCorreo,
  e: EmpresaCorreo,
  antecedentes: AntecedenteCorreo[],
  captura?: CapturaFicha
): MensajeCorreo {
  if (antecedentes.length === 0)
    throw new Error("Sin antecedentes públicos no hay motivo para escribir a la empresa");
  const asunto = `${p.referencia}: ${p.tipoContrato.toLowerCase()} en ${p.municipio} (${p.departamento}) — oportunidad para ${e.razonSocial}`;
  const texto = [
    `Buen día, equipo de ${e.razonSocial}:`,
    `Le escribe el agente de AquaLicita, una plataforma que analiza la contratación pública de agua y saneamiento en Colombia a partir de SECOP II.`,
    `Hemos encontrado un proceso abierto en el que su empresa podría participar:\n\n${p.referencia} · ${nombrePropio(p.entidad)} (${p.municipio}, ${p.departamento})\n${fraseLegible(p.objeto)}\n${lineaProceso(p)}.\n${lineaCierre(p)}`,
    `Por qué pensamos en ustedes: SECOP II registra a su empresa con contratos relacionados:\n${lineaAntecedentes(antecedentes)}`,
    `Todavía no hemos analizado el pliego, así que no podemos decirle si cumple los requisitos. Si le interesa, responda a este correo y el agente revisa el pliego por usted: le dirá qué requisitos cumple, qué le falta y qué empresas suelen ganar procesos parecidos.`,
    `Ficha del proceso en AquaLicita: ${p.urlFicha}` +
      (p.urlSecop ? `\nExpediente en SECOP II: ${p.urlSecop}` : ""),
    AVISO_GRATUITO,
    `La evaluación del agente es orientativa; la decisión oficial es de la entidad contratante.`,
    PIE,
  ].join("\n\n");
  if (!captura) return { asunto, texto, html: aHtml(texto) };
  return {
    asunto,
    texto,
    html: aHtml(texto, { antesDe: "Por qué pensamos", html: htmlCaptura(p, captura) }),
    imagenes: [
      { contentId: CID_CAPTURA, filename: `ficha-${p.id}.jpg`, contenido: captura.contenido },
    ],
  };
}

/** Respuesta cuando la empresa contesta con interés. */
export function construirRespuestaInteres(
  p: ProcesoCorreo,
  e: EmpresaCorreo,
  competidores: CompetidorHistorico[],
  desdeAnio: number
): MensajeCorreo {
  const asunto = `Re: ${p.referencia}: así le ayuda el agente de AquaLicita`;
  const otros = competidores.filter((c) => c.nit !== e.nit).slice(0, 5);
  const bloqueCompetidores = otros.length
    ? `Quién suele ganar procesos parecidos. SECOP II no publica quién presentará oferta hasta el cierre; estas son las empresas que más procesos de este tipo han ganado según SECOP II desde ${desdeAnio}:\n` +
      otros
        .map(
          (c) =>
            `- ${c.nombre} (NIT ${c.nit}): ${c.procesos} proceso${c.procesos === 1 ? "" : "s"} ganado${c.procesos === 1 ? "" : "s"}${c.ultimoAnio ? `, el último en ${c.ultimoAnio}` : ""}`
        )
        .join("\n")
    : `Quién suele ganar procesos parecidos: no encontramos en SECOP II suficientes adjudicaciones comparables para darle una lista fiable.`;
  const texto = [
    `Gracias por responder, equipo de ${e.razonSocial.replace(/\.$/, "")}.`,
    `Esto es lo que el agente hace por ustedes en el proceso ${p.referencia} (${nombrePropio(p.entidad)}):`,
    `1. Revisa el pliego. Nosotros lo obtenemos de SECOP II; si ya lo tienen descargado, pueden adjuntarlo en la respuesta y lo tendremos antes.\n2. Les dice qué requisitos cumplen según sus contratos públicos y qué les falta: experiencia, equipo, indicadores, RUP y documentos.\n3. Les explica cómo se asigna el puntaje y en qué puntos su propuesta sería más débil.`,
    `No podemos prometerles la adjudicación: eso depende de la evaluación de la entidad y de las demás propuestas. Sí podemos decirles con claridad dónde están.`,
    bloqueCompetidores,
    `${lineaCierre(p)} Les enviaremos el análisis en cuanto tengamos el pliego.`,
    AVISO_GRATUITO,
    PIE,
  ].join("\n\n");
  return { asunto, texto, html: aHtml(texto) };
}

/** Recordatorio único a una empresa que no respondió al primer correo. */
export function construirRecordatorio(p: ProcesoCorreo, e: EmpresaCorreo): MensajeCorreo {
  const cierre = formatoCierre(p.cierreFuente);
  const asunto = `Recordatorio: ${p.referencia}, ${p.tipoContrato.toLowerCase()} en ${p.municipio} (${p.departamento})${cierre ? ` — cierra el ${cierre.split(",")[0]}` : ""}`;
  const presupuesto = formatoCop(p.presupuestoCop);
  const texto = [
    `Buen día, equipo de ${e.razonSocial}:`,
    `Hace unos días le escribimos sobre el proceso ${p.referencia} (${nombrePropio(p.entidad)}, ${p.departamento}): ${recortar(sinAlcancesDeInterventoria(fraseLegible(p.objeto)), 200)}${presupuesto ? `, con presupuesto oficial de ${presupuesto}` : ""}. ${lineaCierre(p)}`,
    `Si le interesa, responda a este correo y el agente revisa el pliego por usted: qué requisitos cumple, qué le falta y qué empresas suelen ganar procesos parecidos.`,
    `Ficha del proceso en AquaLicita: ${p.urlFicha}`,
    AVISO_GRATUITO,
    `Este es el único recordatorio que le enviaremos sobre este proceso.`,
    PIE,
  ].join("\n\n");
  return { asunto, texto, html: aHtml(texto) };
}
