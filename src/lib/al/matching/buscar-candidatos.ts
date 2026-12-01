/**
 * Universo de candidatos para un filtro de usuario (SDD §6.3).
 *
 * **SQL acota el universo; NO aplica ningún criterio del usuario.** La consulta
 * solo restringe a lo que recibe ofertas hoy (`condicionAbierto()`) y al borrado
 * lógico, que son alcance, no criterio. Entidad, zona, modalidad, cuantía, texto y UNSPSC los decide entero
 * `evaluarFiltro`.
 *
 * Dos razones, y las dos se aprendieron a golpes en este módulo:
 *
 * 1. **Un criterio aplicado en SQL es un descarte que `al_descartes` nunca ve.**
 *    La primera versión filtraba zona y cuantía en el `WHERE`, y el resultado
 *    fue que `fuera_de_zona`, `fuera_de_cuantia`, `entidad_no_listada` y
 *    `modalidad_no_listada` no podían aparecer jamás en la auditoría: cuatro de
 *    los siete motivos eran código muerto. El usuario no podía saber que perdió
 *    una licitación por estar fuera de su departamento — que es justo el tipo de
 *    silencio que este módulo existe para hacer visible.
 * 2. **Duplicar la semántica en SoQL y en TS es cómo divergen.** Ya hay que
 *    mantener la comparación de texto insensible a tildes en un solo sitio;
 *    mantener además el resto de predicados en dos lenguajes es pedir que se
 *    separen, y el síntoma de que se separen vuelve a ser silencio.
 *
 * El coste es despreciable: la red sectorial ya se aplicó en ingesta, así que el
 * universo que recibe ofertas son ~120 procesos (2026-12-01), no 90.000.
 *
 * Política de fallback (adelgazamiento de raw_record): igual que `recientes.ts`
 * y a diferencia de `db-search.ts`, esta consulta NO hace `coalesce` al
 * payload — lee directo de las columnas de `proceso`. Hasta que corra el
 * backfill, los campos promovidos que aún no tienen columna llena vienen
 * `null` para `evaluarFiltro`. Aceptado porque el cron de matching que corre
 * esto está pausado durante la ventana del corte (`vercel.json`), así que no
 * hay usuarios viendo resultados degradados mientras tanto.
 */

import { eq, isNull, sql, type SQL } from "drizzle-orm";
import { db } from "@/src/lib/db/client";
import { proceso } from "@/src/lib/db/schema/hechos";
import { entidad } from "@/src/lib/db/schema/catalogos";
import { UNSPSC_PREFIX } from "@/src/lib/secop/ingest-net";
import { condicionAbierto } from "@/src/lib/secop/agregados";
import type { ProcesoEvaluable } from "./tipos";

export interface OpcionesBusqueda {
  /**
   * `"recibe_ofertas"` (por defecto) = `condicionAbierto()`: estado abierto y
   * recepción vigente en Colombia, el mismo universo de la vitrina, el mapa y el
   * matching del perfil. `"todos"` = sin acotar (solo para el script `--todos`).
   *
   * Hasta el 2026-12-01 era `estado_actual = 'Abierto'`: medido ese día, 601
   * procesos y ninguno recibía ofertas, porque los que reciben vienen como
   * «Publicado». Los filtros no producían una coincidencia nueva desde el
   * 2026-09-20.
   */
  universo?: "recibe_ofertas" | "todos";
  limit?: number;
}

const LIMITE_DEFECTO = 2000;

export interface ResultadoBusqueda {
  items: ProcesoEvaluable[];
  /**
   * `true` si se alcanzó el tope y hay candidatos sin mirar. En este módulo eso
   * NO puede pasar en silencio: un truncamiento es exactamente el fallo que
   * `al_descartes` existe para hacer visible. El caller debe reportarlo.
   */
  truncado: boolean;
}

export async function buscarCandidatos(opts: OpcionesBusqueda = {}): Promise<ResultadoBusqueda> {
  const limite = opts.limit ?? LIMITE_DEFECTO;

  // `condicionAbierto()` ya incluye `deleted_at IS NULL`.
  const condicion: SQL | undefined =
    opts.universo === "todos" ? isNull(proceso.deletedAt) : condicionAbierto();

  const rows = await db
    .select({
      secopProcesoId: proceso.secopProcesoId,
      objeto: proceso.objeto,
      modalidad: proceso.modalidad,
      divipola: proceso.geografiaId,
      entidadNit: entidad.nitCanonico,
      valorEstimado: sql<string | null>`${proceso.valorEstimado}::text`,
      nombre: proceso.objeto,
      descripcion: proceso.descripcion,
      unspscRaw: proceso.unspsc,
    })
    .from(proceso)
    .leftJoin(entidad, eq(entidad.id, proceso.entidadId))
    .where(condicion)
    .limit(limite);

  const items = rows.map((r) => ({
    secopProcesoId: r.secopProcesoId,
    objeto: r.objeto,
    nombre: r.nombre,
    descripcion: r.descripcion,
    unspsc: normalizarUnspsc(r.unspscRaw),
    entidadNit: r.entidadNit,
    divipola: r.divipola,
    modalidad: r.modalidad,
    valorEstimado: r.valorEstimado,
  }));

  return { items, truncado: rows.length >= limite };
}

/** "V1.83101500" -> "83101500". El prefijo es de versión, no del código. */
function normalizarUnspsc(raw: string | null): string | null {
  if (!raw) return null;
  const s = raw.startsWith(UNSPSC_PREFIX) ? raw.slice(UNSPSC_PREFIX.length) : raw;
  const d = s.replace(/\D/g, "");
  return d || null;
}
