import { Resend } from "resend";
import type { MensajeCorreo } from "./tipos";

/**
 * Adaptador de envío del agente. Usa su propia clave y remitente, separados del
 * digest y del alta (runbook de correo, «Decisión 0»): una queja de spam aquí no
 * debe dañar la entrega de los correos de cuenta.
 *
 *   AGENTE_RESEND_KEY   clave de Resend con permiso de envío para el dominio del remitente
 *   AGENTE_EMAIL_FROM   por defecto «AquaLicita Agente <agente@novedades.aqualicita.com>»: el plan
 *                       gratuito de Resend no admite verificar la raíz (límite de dominios), y
 *                       `novedades.` ya está verificado (decisión del propietario, 2026-12-01)
 *   AGENTE_REPLY_TO     por defecto agente@aqualicita.com (debe existir el buzón)
 */
export const REMITENTE_POR_DEFECTO = "AquaLicita Agente <agente@novedades.aqualicita.com>";
export const RESPONDER_A_POR_DEFECTO = "agente@aqualicita.com";

export type ResultadoEnvio =
  | { estado: "enviado"; idProveedor: string }
  | { estado: "rechazado"; error: string }
  | { estado: "ambiguo"; error: string };

export async function enviarCorreoAgente(
  destinatario: string,
  m: MensajeCorreo,
  claveIdempotencia: string
): Promise<ResultadoEnvio> {
  const apiKey = process.env.AGENTE_RESEND_KEY;
  if (!apiKey) return { estado: "rechazado", error: "AGENTE_RESEND_KEY no definida" };
  const from = process.env.AGENTE_EMAIL_FROM?.trim() || REMITENTE_POR_DEFECTO;
  const replyTo = process.env.AGENTE_REPLY_TO?.trim() || RESPONDER_A_POR_DEFECTO;
  const baja = `mailto:${replyTo}?subject=BAJA`;
  try {
    const { data, error } = await new Resend(apiKey).emails.send(
      {
        from,
        to: destinatario,
        replyTo,
        subject: m.asunto,
        text: m.texto,
        html: m.html,
        headers: { "List-Unsubscribe": `<${baja}>` },
        ...(m.imagenes?.length
          ? {
              attachments: m.imagenes.map((i) => ({
                filename: i.filename,
                content: i.contenido,
                contentId: i.contentId,
              })),
            }
          : {}),
      },
      { idempotencyKey: claveIdempotencia }
    );
    if (error) {
      // El SDK convierte un fallo de red en un error sin código HTTP: no se sabe si
      // el correo salió, así que no es un rechazo y no se puede repetir a ciegas.
      const codigo = (error as { statusCode?: number | null }).statusCode;
      return codigo == null
        ? { estado: "ambiguo", error: error.message }
        : { estado: "rechazado", error: `${codigo} ${error.message}` };
    }
    if (!data?.id) return { estado: "ambiguo", error: "Resend no devolvió identificador" };
    return { estado: "enviado", idProveedor: data.id };
  } catch (e) {
    // Red caída o tiempo agotado: no se sabe si salió. No se repite a ciegas.
    return { estado: "ambiguo", error: e instanceof Error ? e.message : String(e) };
  }
}
