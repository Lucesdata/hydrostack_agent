/**
 * Tipos del piloto de correo del agente (docs/agent/correo-piloto.md).
 * Todo lo que llega aquí sale de datos abiertos de SECOP II, sin datos de
 * representantes legales ni de personas naturales.
 */

/** Proceso tal como lo publica `p6dx-8zbt`, reducido a lo que usa el mensaje. */
export interface ProcesoCorreo {
  id: string; // CO1.REQ.…
  referencia: string;
  entidad: string;
  departamento: string;
  municipio: string;
  objeto: string;
  modalidad: string;
  tipoContrato: string;
  presupuestoCop: string | null; // entero decimal como texto; null si no publicado
  duracion: string | null; // «14 Mes(es)»
  /** Valor original de la fuente, sin zona (`2026-12-14T10:00:00.000`). */
  cierreFuente: string | null;
  estadoApertura: string; // «Abierto» / «Cerrado»
  urlSecop: string | null;
  urlFicha: string;
}

/** Contrato público que justifica escribir a la empresa. */
export interface AntecedenteCorreo {
  idContrato: string;
  /** Razón social con la que SECOP registró el contrato (puede ser un nombre anterior). */
  nombreProveedor?: string;
  entidad: string;
  departamento: string | null;
  anio: number | null;
  objeto: string;
}

export type TipoCorreo = "generico" | "posible_personal" | "dominio_publico" | "invalido";

/** Empresa destinataria: persona jurídica con NIT. */
export interface EmpresaCorreo {
  nit: string;
  razonSocial: string;
  correo: string;
  tipoCorreo: TipoCorreo;
}

/** Ganador histórico de procesos parecidos (dato público de SECOP II). */
export interface CompetidorHistorico {
  nombre: string;
  nit: string;
  /** Procesos distintos ganados (un proceso con lotes cuenta una vez). */
  procesos: number;
  ultimoAnio: number | null;
}

export interface ImagenCorreo {
  contentId: string;
  filename: string;
  contenido: Buffer;
}

export interface MensajeCorreo {
  asunto: string;
  texto: string;
  html: string;
  /** Imágenes insertadas en el HTML con `cid:`. */
  imagenes?: ImagenCorreo[];
}
