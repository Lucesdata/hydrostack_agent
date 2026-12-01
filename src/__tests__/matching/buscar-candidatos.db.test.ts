/**
 * El universo de los filtros es lo que **recibe ofertas hoy** (`condicionAbierto()`),
 * el mismo que usan la vitrina, el mapa y el matching del perfil.
 *
 * Medido en la base viva el 2026-12-01: la consulta anterior pedía
 * `estado_actual = 'Abierto'` y encontraba 601 procesos, ninguno con recepción
 * vigente, mientras los 120 que sí recibían ofertas venían como «Publicado». Los
 * filtros no producían una coincidencia nueva desde el 2026-09-20 y el correo
 * diario no tenía nada que contar.
 */
import path from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { migrate } from "drizzle-orm/pglite/migrator";

vi.mock("@/src/lib/db/client", async () => {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const schema = await import("@/src/lib/db/schema");
  const client = new PGlite();
  return { db: drizzle(client, { schema }), pool: { end: () => client.close() }, schema };
});

import { db } from "@/src/lib/db/client";
import { proceso } from "@/src/lib/db/schema";
import { buscarCandidatos } from "@/src/lib/al/matching/buscar-candidatos";

beforeAll(async () => {
  await migrate(db as never, { migrationsFolder: path.resolve(__dirname, "../../../drizzle") });
  await db.insert(proceso).values([
    // Recibe ofertas: «Publicado» con recepción futura.
    {
      secopProcesoId: "RECIBE",
      estadoApertura: "Abierto",
      estadoActual: "Publicado",
      fechaRecepcion: "2999-01-01",
      unspsc: "V1.83101500",
    },
    // Lo que encontraba la consulta vieja: estado «Abierto» con la recepción vencida.
    {
      secopProcesoId: "VENCIDO_ABIERTO",
      estadoApertura: "Abierto",
      estadoActual: "Abierto",
      fechaRecepcion: "2000-01-01",
    },
    // Publicado pero ya no recibe.
    {
      secopProcesoId: "VENCIDO_PUBLICADO",
      estadoApertura: "Abierto",
      estadoActual: "Publicado",
      fechaRecepcion: "2000-01-01",
    },
    // Sin fecha de recepción (régimen especial): no se puede afirmar que reciba.
    {
      secopProcesoId: "SIN_FECHA",
      estadoApertura: "Abierto",
      estadoActual: "Abierto",
      fechaRecepcion: null,
    },
  ]);
}, 30000);

describe("buscarCandidatos", () => {
  it("por defecto solo trae lo que recibe ofertas hoy", async () => {
    const { items, truncado } = await buscarCandidatos();
    expect(items.map((p) => p.secopProcesoId)).toEqual(["RECIBE"]);
    expect(items[0].unspsc).toBe("83101500");
    expect(truncado).toBe(false);
  });

  it("con universo «todos» (el script --todos) no acota", async () => {
    const { items } = await buscarCandidatos({ universo: "todos" });
    expect(items.map((p) => p.secopProcesoId).sort()).toEqual([
      "RECIBE",
      "SIN_FECHA",
      "VENCIDO_ABIERTO",
      "VENCIDO_PUBLICADO",
    ]);
  });
});
