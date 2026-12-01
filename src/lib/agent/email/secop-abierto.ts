import type { AntecedenteCorreo, CompetidorHistorico, EmpresaCorreo, ProcesoCorreo } from "./tipos";
import { clasificarCorreo } from "./politica";
import { slugDeProceso } from "@/src/lib/secop/slug";

/**
 * Lecturas de datos abiertos de SECOP II (datos.gov.co, SODA) para el piloto de
 * correo. Solo lectura y **siempre con `$select` explícito**: los conjuntos de
 * proveedores y contratos traen también datos de representantes legales
 * (nombre, documento, teléfono, correo) que el agente no lee ni guarda.
 */

const BASE = "https://www.datos.gov.co/resource";
export const CONJUNTOS = {
  procesos: "p6dx-8zbt",
  contratos: "jbjy-vk9h",
  proveedores: "qmzu-gj57",
} as const;

type Fila = Record<string, unknown>;

async function soda(conjunto: string, params: Record<string, string>): Promise<Fila[]> {
  const url = new URL(`${BASE}/${conjunto}.json`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const r = await fetch(url, { headers: { accept: "application/json" } });
  if (!r.ok) throw new Error(`datos.gov.co ${conjunto} respondió ${r.status}`);
  const d = (await r.json()) as unknown;
  if (!Array.isArray(d)) throw new Error(`datos.gov.co ${conjunto}: respuesta inesperada`);
  return d as Fila[];
}

const s = (v: unknown): string => (typeof v === "string" ? v : "");
const lit = (v: string) => `'${v.replace(/'/g, "''")}'`;
const ID_PROCESO = /^CO1\.REQ\.\d+$/;
const NIT = /^\d{6,10}$/;

export async function leerProceso(id: string): Promise<ProcesoCorreo> {
  if (!ID_PROCESO.test(id)) throw new Error(`Identificador de proceso inválido: ${id}`);
  const filas = await soda(CONJUNTOS.procesos, {
    $select:
      "id_del_proceso,referencia_del_proceso,entidad,departamento_entidad,ciudad_entidad,descripci_n_del_procedimiento,nombre_del_procedimiento,modalidad_de_contratacion,tipo_de_contrato,precio_base,duracion,unidad_de_duracion,fecha_de_recepcion_de,estado_de_apertura_del_proceso,urlproceso",
    $where: `id_del_proceso=${lit(id)}`,
    $limit: "2",
  });
  if (filas.length !== 1) throw new Error(`${id}: se esperaba 1 fila y hay ${filas.length}`);
  const f = filas[0];
  const objeto = s(f.descripci_n_del_procedimiento) || s(f.nombre_del_procedimiento);
  const url = f.urlproceso as { url?: string } | string | undefined;
  return {
    id,
    referencia: s(f.referencia_del_proceso),
    entidad: s(f.entidad),
    departamento: s(f.departamento_entidad),
    municipio: s(f.ciudad_entidad),
    objeto,
    modalidad: s(f.modalidad_de_contratacion),
    tipoContrato: s(f.tipo_de_contrato),
    presupuestoCop: s(f.precio_base) || null,
    duracion: f.duracion ? `${s(f.duracion)} ${s(f.unidad_de_duracion)}`.trim() : null,
    cierreFuente: s(f.fecha_de_recepcion_de) || null,
    estadoApertura: s(f.estado_de_apertura_del_proceso),
    urlSecop: (typeof url === "string" ? url : url?.url) ?? null,
    urlFicha: `https://aqualicita.com/licitaciones/${slugDeProceso(s(f.nombre_del_procedimiento) || objeto, id)}`,
  };
}

/** Correo de contacto de la empresa (no el del representante legal). */
export async function leerContactoEmpresa(nit: string): Promise<EmpresaCorreo | null> {
  if (!NIT.test(nit)) throw new Error(`NIT inválido: ${nit}`);
  const filas = await soda(CONJUNTOS.proveedores, {
    $select: "nit,nombre,correo,esta_activa",
    $where: `nit=${lit(nit)}`,
    $limit: "2",
  });
  const f = filas.find((x) => s(x.esta_activa) === "Si") ?? filas[0];
  if (!f || !s(f.correo)) return null;
  return {
    nit,
    razonSocial: s(f.nombre),
    correo: s(f.correo).trim(),
    tipoCorreo: clasificarCorreo(s(f.correo)),
  };
}

const AGUA =
  "(upper(objeto_del_contrato) like '%ACUEDUCTO%' OR upper(objeto_del_contrato) like '%ALCANTARILLADO%' OR upper(objeto_del_contrato) like '%AGUA POTABLE%' OR upper(objeto_del_contrato) like '%PLANTA DE TRATAMIENTO%' OR upper(objeto_del_contrato) like '%PTAP%' OR upper(objeto_del_contrato) like '%PTAR%' OR upper(objeto_del_contrato) like '%SANEAMIENTO%')";

/**
 * Contratos públicos del sector agua del mismo tipo que el proceso. SECOP II
 * registra a veces una interventoría como «Prestación de servicios» u «Otro»: si
 * el proceso es de interventoría, también cuenta un objeto que empieza por
 * «INTERVENTORÍA». Primero los que comparten tema con el proceso (`prioridad`),
 * después por valor.
 */
export async function leerAntecedentes(
  nit: string,
  tipoContrato: string,
  prioridad: RegExp | null = null
): Promise<AntecedenteCorreo[]> {
  if (!NIT.test(nit)) throw new Error(`NIT inválido: ${nit}`);
  const tipo =
    tipoContrato === "Interventoría"
      ? `(tipo_de_contrato=${lit(tipoContrato)} OR upper(objeto_del_contrato) like 'INTERVENTOR%')`
      : `tipo_de_contrato=${lit(tipoContrato)}`;
  const filas = await soda(CONJUNTOS.contratos, {
    $select:
      "id_contrato,proveedor_adjudicado,nombre_entidad,departamento,fecha_de_firma,objeto_del_contrato,valor_del_contrato",
    $where: `documento_proveedor=${lit(nit)} AND ${tipo} AND ${AGUA}`,
    $order: "valor_del_contrato DESC",
    $limit: "20",
  });
  const vistos = new Set<string>();
  const unicos = filas.filter((f) => !vistos.has(s(f.id_contrato)) && vistos.add(s(f.id_contrato)));
  const pesa = (f: Fila) =>
    prioridad && prioridad.test(s(f.objeto_del_contrato).toUpperCase()) ? 0 : 1;
  return unicos
    .map((f, i) => ({ f, i }))
    .sort((a, b) => pesa(a.f) - pesa(b.f) || a.i - b.i)
    .map(({ f }) => ({
      idContrato: s(f.id_contrato),
      nombreProveedor: s(f.proveedor_adjudicado),
      entidad: s(f.nombre_entidad).replace(/\*+$/, ""),
      departamento:
        s(f.departamento) && s(f.departamento) !== "No Definido" ? s(f.departamento) : null,
      anio: s(f.fecha_de_firma) ? Number(s(f.fecha_de_firma).slice(0, 4)) : null,
      objeto: s(f.objeto_del_contrato),
    }));
}

/** Tema del proceso para ordenar antecedentes: PTAP, PTAR, acueducto o alcantarillado. */
export function prioridadDeObjeto(objeto: string): RegExp | null {
  const o = objeto.toUpperCase();
  if (/PTAP|AGUA POTABLE/.test(o) && /PLANTA|PTAP/.test(o))
    return /PTAP|PLANTA DE TRATAMIENTO DE AGUA POTABLE|POTABILIZ/;
  if (/PTAR|AGUAS RESIDUALES/.test(o)) return /PTAR|AGUAS RESIDUALES/;
  if (/ALCANTARILLADO/.test(o)) return /ALCANTARILLADO/;
  if (/ACUEDUCTO/.test(o)) return /ACUEDUCTO/;
  return null;
}

/**
 * Quién más ha ganado contratos parecidos (mismo tipo; claves del objeto separadas por «|»)
 * desde `desde`. Solo NIT: nunca personas naturales.
 */
export async function leerCompetidores(
  tipoContrato: string,
  palabraClave: string,
  desde: string
): Promise<CompetidorHistorico[]> {
  const claves = palabraClave
    .split("|")
    .map((c) =>
      c
        .toUpperCase()
        .replace(/[^A-ZÁÉÍÓÚÑ ]/g, "")
        .trim()
    )
    .filter(Boolean);
  if (claves.length === 0) throw new Error("Sin palabra clave para buscar competidores");
  const tema = claves.map((c) => `upper(objeto_del_contrato) like ${lit(`%${c}%`)}`).join(" OR ");
  const filas = await soda(CONJUNTOS.contratos, {
    $select:
      "documento_proveedor,proveedor_adjudicado,count(distinct proceso_de_compra) as n,max(fecha_de_firma) as ultima",
    $where: `tipo_de_contrato=${lit(tipoContrato)} AND tipodocproveedor='NIT' AND fecha_de_firma >= ${lit(desde)} AND (${tema})`,
    $group: "documento_proveedor,proveedor_adjudicado",
    $order: "n DESC",
    $limit: "8",
  });
  return filas
    .filter((f) => NIT.test(s(f.documento_proveedor)))
    .map((f) => ({
      nit: s(f.documento_proveedor),
      nombre: s(f.proveedor_adjudicado),
      procesos: Number(s(f.n)) || 0,
      ultimoAnio: s(f.ultima) ? Number(s(f.ultima).slice(0, 4)) : null,
    }));
}
