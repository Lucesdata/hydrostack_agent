/**
 * Plantilla del correo diario agregado (SDD §7.1, Fase 6).
 *
 * **Un solo correo por cuenta y día**, con todo dentro. Tres filtros con novedad
 * no son tres correos: son tres secciones. Mandar uno por filtro es la vía más
 * rápida a que el usuario ponga una regla de "mover a archivados".
 *
 * Orden fijado por el SDD, y no es estético:
 *   1. **Cambios detectados con su diff** — un cambio en un pliego que ya estás evaluando es
 *      lo más urgente que te puede pasar, y "hubo una adenda" sin decir qué
 *      cambió no sirve de nada.
 *   2. **Adjudicaciones** — quién ganó y a qué precio.
 *   3. **Aperturas** — lo nuevo que casó con tus filtros.
 *   4. Enlace al reporte permanente y baja de un clic.
 *
 * Reusa las utilidades de formato de `/mis-coincidencias` para que el correo y
 * la página digan lo mismo, igual que hace `email/digest.ts`.
 *
 * **Cada sección va topada.** Medido con datos reales: un filtro sin criterios
 * produjo 547 aperturas en un solo correo — eso no es un digest, es un volcado, y
 * nadie lo lee. Y no es un caso raro: el PRIMER día de cualquier filtro nuevo
 * todo es nuevo, así que el primer correo siempre sería una avalancha. El correo
 * muestra lo más relevante y remite al reporte permanente, que sí los tiene
 * todos: para eso existe.
 */

import { sentenceCaseTitle, formatCopCompact } from "@/src/components/secop/format";
import { montoConDato } from "@/src/lib/secop/monto";
import { signUnsubscribeToken } from "@/src/lib/email/unsubscribe-token";
import type { Digest } from "@/src/lib/email/digest";
import type { Match } from "@/src/lib/matching/match";
import type { Novedades, NovedadEvento, NovedadApertura } from "./recopilar";
import { appUrl } from "@/src/lib/app-url";

function withUtm(url: string): string {
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}utm_source=aqualicita&utm_medium=email&utm_campaign=digest`;
}

/**
 * Las cuantías llegan de Postgres como texto (`numeric::text`), pero
 * `formatCopCompact` espera número — el mismo contrato que ya usa
 * `/mis-coincidencias`. Un valor no numérico se trata como ausente, no como 0:
 * "$0 M" afirmaría un precio que nadie publicó. Y un "0.00" literal tampoco es
 * un precio: SECOP guarda 0 donde no hubo cuantía (ver `lib/secop/monto.ts`),
 * así que la línea de la tarjeta dice "—".
 *
 * Esto vale para la línea que resume el proceso, NO para `tablaDelta`: ahí el
 * 0 es el dato —"de 0.00 a 2000.00" es lo que cambió en el pliego— y se
 * imprime tal cual lo publicó SECOP.
 */
function cop(v: string | null): string {
  return formatCopCompact(montoConDato(v));
}

function esc(s: string | null): string {
  if (!s) return "";
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Ítems por sección en el correo. El resto vive en el reporte, cuyo enlace va
 * al pie. Diez cabe en una pantalla de móvil sin scroll infinito.
 */
const TOPE_POR_SECCION = 10;

const CARD = "border:1px solid #E5E5E0;border-radius:8px;padding:14px 16px;margin-bottom:10px;";
const H2 = "margin:24px 0 10px;font-size:15px;font-weight:600;color:#0A1F1C;";

function titulo(n: { titulo: string | null; secopProcesoId: string }): string {
  return sentenceCaseTitle(n.titulo || n.secopProcesoId);
}

/** El diff, que es lo que convierte una adenda en información. */
function tablaDelta(n: NovedadEvento): string {
  if (!n.delta || n.delta.length === 0) return "";
  const filas = n.delta
    .map((d) => {
      const antes = d.antes === null ? "—" : esc(d.antes);
      const despues = d.despues === null ? "—" : esc(d.despues);
      const valores =
        d.antes === null && d.despues === null
          ? '<em style="color:#8A938F;">cambió</em>'
          : `<span style="color:#8A938F;text-decoration:line-through;">${antes}</span> → <strong>${despues}</strong>`;
      return `<tr><td style="padding:2px 8px 2px 0;color:#525B5A;">${esc(d.etiqueta)}</td><td style="padding:2px 0;">${valores}</td></tr>`;
    })
    .join("");
  return `<table style="font-size:12px;border-collapse:collapse;margin-top:6px;">${filas}</table>`;
}

function tarjetaEvento(n: NovedadEvento, mostrarDelta: boolean): string {
  const link = n.url ? withUtm(n.url) : null;
  return `
    <div style="${CARD}">
      <p style="margin:0 0 4px;font-weight:600;font-size:14px;">${esc(titulo(n))}</p>
      <p style="margin:0 0 6px;font-size:12px;color:#525B5A;">${esc(n.entidad)} · ${cop(n.valorNuevo ?? n.valorEstimado)}</p>
      ${mostrarDelta ? tablaDelta(n) : ""}
      ${link ? `<p style="margin:8px 0 0;font-size:13px;"><a href="${link}" style="color:#0369A1;">Ver en SECOP</a></p>` : ""}
    </div>`;
}

function tarjetaApertura(n: NovedadApertura): string {
  const link = n.url ? withUtm(n.url) : null;
  return `
    <div style="${CARD}">
      <p style="margin:0 0 4px;font-weight:600;font-size:14px;">${esc(sentenceCaseTitle(n.titulo || n.secopProcesoId))}</p>
      <p style="margin:0 0 6px;font-size:12px;color:#525B5A;">${esc(n.entidad)} · ${cop(n.valorEstimado)}${n.filtroNombre ? ` · filtro “${esc(n.filtroNombre)}”` : ""}</p>
      ${link ? `<p style="margin:0;font-size:13px;"><a href="${link}" style="color:#0369A1;">Ver en SECOP</a></p>` : ""}
    </div>`;
}

/** Coincidencias del perfil de oferente: la sección que ya existía, integrada. */
function tarjetaMatch(m: Match): string {
  const link = m.proceso.url ? withUtm(m.proceso.url) : null;
  return `
    <div style="${CARD}">
      <p style="margin:0 0 4px;font-weight:600;font-size:14px;">${esc(sentenceCaseTitle(m.proceso.nombre || m.proceso.referencia))}</p>
      <p style="margin:0 0 6px;font-size:12px;color:#525B5A;">${esc(m.proceso.entidad)} · ${formatCopCompact(m.proceso.valorAdjudicacion ?? m.proceso.precioBase)}</p>
      ${link ? `<p style="margin:0;font-size:13px;"><a href="${link}" style="color:#0369A1;">Ver en SECOP</a></p>` : ""}
    </div>`;
}

/** "y 537 más" con enlace al reporte, o nada si no se recortó. */
function resto(total: number, url: string | null): string {
  const n = total - TOPE_POR_SECCION;
  if (n <= 0) return "";
  const texto = `y ${n.toLocaleString("es-CO")} más`;
  return url
    ? `<p style="margin:2px 0 0;font-size:12.5px;"><a href="${url}" style="color:#0369A1;">${texto} en el reporte completo</a></p>`
    : `<p style="margin:2px 0 0;font-size:12.5px;color:#8A938F;">${texto}</p>`;
}

/** Igual que `resto`: sin reporte no se promete uno (`/reportes` salió el 2026-09-27). */
function restoTexto(total: number, hayReporte: boolean): string[] {
  const n = total - TOPE_POR_SECCION;
  if (n <= 0) return [];
  const texto = `  … y ${n.toLocaleString("es-CO")} más`;
  return [hayReporte ? `${texto} en el reporte completo` : texto];
}

function asunto(n: Novedades, matches: number): string {
  const partes: string[] = [];
  // «cambio», no «adenda»: `al_proceso_evento` registra cambios detectados en los
  // datos del SECOP (casi siempre el estado del procedimiento), y un cambio
  // detectado no se llama adenda oficial (regla de la ficha, 2026-10-06).
  if (n.adendas.length)
    partes.push(`${n.adendas.length} cambio${n.adendas.length > 1 ? "s" : ""}`);
  if (n.adjudicaciones.length)
    partes.push(`${n.adjudicaciones.length} adjudicada${n.adjudicaciones.length > 1 ? "s" : ""}`);
  if (n.aperturas.length)
    partes.push(`${n.aperturas.length} nueva${n.aperturas.length > 1 ? "s" : ""}`);
  if (partes.length === 0 && matches > 0) {
    return matches === 1
      ? "1 licitación de agua y saneamiento que te conviene"
      : `${matches} licitaciones de agua y saneamiento que te convienen`;
  }
  // El asunto dice QUÉ hay, no cuántas cosas hay: "3 cambios" se abre, "3
  // novedades" no.
  return partes.length ? `AquaLicita: ${partes.join(", ")}` : "AquaLicita";
}

export function renderDigestAgregado(
  novedades: Novedades,
  usuario: { id: string; email: string },
  reporteUrl: string | null,
  matchesPerfil: Match[] = []
): Digest {
  const unsubscribeUrl = `${appUrl()}/api/alertas/unsubscribe?token=${signUnsubscribeToken(usuario.id)}`;

  const secciones: string[] = [];
  const lineas: string[] = [];

  if (novedades.adendas.length) {
    secciones.push(`<h2 style="${H2}">Cambios en procesos que sigues</h2>`);
    secciones.push(
      ...novedades.adendas.slice(0, TOPE_POR_SECCION).map((n) => tarjetaEvento(n, true))
    );
    secciones.push(resto(novedades.adendas.length, reporteUrl));
    lineas.push("CAMBIOS EN PROCESOS QUE SIGUES");
    for (const n of novedades.adendas.slice(0, TOPE_POR_SECCION)) {
      lineas.push(`- ${titulo(n)} (${n.entidad ?? "—"})`);
      for (const d of n.delta ?? []) {
        lineas.push(`    ${d.etiqueta}: ${d.antes ?? "—"} → ${d.despues ?? "—"}`);
      }
    }
    lineas.push(...restoTexto(novedades.adendas.length, reporteUrl !== null), "");
  }

  if (novedades.adjudicaciones.length) {
    secciones.push(`<h2 style="${H2}">Adjudicadas</h2>`);
    secciones.push(
      ...novedades.adjudicaciones.slice(0, TOPE_POR_SECCION).map((n) => tarjetaEvento(n, true))
    );
    secciones.push(resto(novedades.adjudicaciones.length, reporteUrl));
    lineas.push("ADJUDICADAS");
    lineas.push(
      ...novedades.adjudicaciones
        .slice(0, TOPE_POR_SECCION)
        .map((n) => `- ${titulo(n)} (${n.entidad ?? "—"})`)
    );
    lineas.push(...restoTexto(novedades.adjudicaciones.length, reporteUrl !== null), "");
  }

  if (novedades.aperturas.length) {
    secciones.push(`<h2 style="${H2}">Nuevas que casan con tus filtros</h2>`);
    secciones.push(...novedades.aperturas.slice(0, TOPE_POR_SECCION).map(tarjetaApertura));
    secciones.push(resto(novedades.aperturas.length, reporteUrl));
    lineas.push("NUEVAS QUE CASAN CON TUS FILTROS");
    lineas.push(
      ...novedades.aperturas
        .slice(0, TOPE_POR_SECCION)
        .map((n) => `- ${sentenceCaseTitle(n.titulo || n.secopProcesoId)} (${n.entidad ?? "—"})`)
    );
    lineas.push(...restoTexto(novedades.aperturas.length, reporteUrl !== null), "");
  }

  if (matchesPerfil.length) {
    secciones.push(`<h2 style="${H2}">Coincidencias con tu perfil</h2>`);
    secciones.push(...matchesPerfil.slice(0, TOPE_POR_SECCION).map(tarjetaMatch));
    secciones.push(resto(matchesPerfil.length, reporteUrl));
    lineas.push("COINCIDENCIAS CON TU PERFIL");
    lineas.push(
      ...matchesPerfil
        .slice(0, TOPE_POR_SECCION)
        .map(
          (m) =>
            `- ${sentenceCaseTitle(m.proceso.nombre || m.proceso.referencia)} (${m.proceso.entidad})`
        )
    );
    lineas.push(...restoTexto(matchesPerfil.length, reporteUrl !== null), "");
  }

  const pie = reporteUrl
    ? `<p style="margin-top:20px;font-size:13px;"><a href="${reporteUrl}" style="color:#0369A1;">Ver el reporte completo del día</a></p>`
    : "";

  const html = [
    '<div style="font-family:system-ui,sans-serif;color:#0A1F1C;max-width:560px;margin:0 auto;">',
    ...secciones,
    pie,
    `<p style="margin-top:24px;font-size:11px;color:#8A938F;">Recibes esto porque tienes alertas activas en tu cuenta de AquaLicita. <a href="${unsubscribeUrl}" style="color:#8A938F;">Darme de baja</a>.</p>`,
    "</div>",
  ].join("\n");

  const text = [
    ...lineas,
    ...(reporteUrl ? [`Reporte completo: ${reporteUrl}`, ""] : []),
    `Darte de baja: ${unsubscribeUrl}`,
  ].join("\n");

  return { subject: asunto(novedades, matchesPerfil.length), html, text, unsubscribeUrl };
}
