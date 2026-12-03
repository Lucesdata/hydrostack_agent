import { describe, expect, it } from "vitest";
import { puedeRecordar, type EnvioRegistrado } from "@/src/lib/agent/email/politica";
import { AVISO_GRATUITO, construirRecordatorio } from "@/src/lib/agent/email/mensajes";
import type { EmpresaCorreo, ProcesoCorreo } from "@/src/lib/agent/email/tipos";

const P = "CO1.REQ.11443426";
const NIT = "800190821";
const inicial: EnvioRegistrado = {
  procesoId: P,
  nit: NIT,
  finalidad: "inicial",
  estado: "enviado",
  en: "2026-12-01T19:00:00.000Z",
};
const dia5 = new Date("2026-12-05T14:00:00Z");

describe("puedeRecordar", () => {
  it("permite el recordatorio a los 3 días del primer correo real", () => {
    expect(puedeRecordar([inicial], P, NIT, dia5)).toEqual({ ok: true });
  });
  it("bloquea antes de 3 días", () => {
    expect(puedeRecordar([inicial], P, NIT, new Date("2026-12-03T12:00:00Z")).ok).toBe(false);
  });
  it("bloquea si no hubo primer correo real (solo pruebas, fallidos u otro NIT)", () => {
    expect(puedeRecordar([{ ...inicial, prueba: true }], P, NIT, dia5).ok).toBe(false);
    expect(puedeRecordar([{ ...inicial, estado: "rechazado" }], P, NIT, dia5).ok).toBe(false);
    expect(puedeRecordar([{ ...inicial, nit: "800176931" }], P, NIT, dia5).ok).toBe(false);
    expect(puedeRecordar([], P, NIT, dia5).ok).toBe(false);
  });
  it("solo un recordatorio por empresa y proceso", () => {
    const yaRecordado = { ...inicial, finalidad: "recordatorio", en: "2026-12-05T13:00:00.000Z" };
    expect(puedeRecordar([inicial, yaRecordado], P, NIT, dia5).ok).toBe(false);
    // Un recordatorio de prueba no cuenta.
    expect(puedeRecordar([inicial, { ...yaRecordado, prueba: true }], P, NIT, dia5).ok).toBe(true);
  });
});

describe("construirRecordatorio", () => {
  const proceso: ProcesoCorreo = {
    id: P,
    referencia: "CMA-005-2026",
    entidad: "MUNICIPIO DE URIBIA",
    departamento: "La Guajira",
    municipio: "Uribia",
    objeto: "INTERVENTORÍA A LA CONSTRUCCIÓN DE PLANTA DE TRATAMIENTO DE AGUA POTABLE (PTAP)",
    modalidad: "Concurso de méritos abierto",
    tipoContrato: "Interventoría",
    presupuestoCop: "1209989134",
    duracion: "14 Mes(es)",
    cierreFuente: "2026-12-14T10:00:00.000",
    estadoApertura: "Abierto",
    urlSecop: null,
    urlFicha: "https://aqualicita.com/licitaciones/x--CO1.REQ.11443426",
  };
  const empresa: EmpresaCorreo = {
    nit: NIT,
    razonSocial: "CONCEP S.A.S.",
    correo: "comercial@concep.com.co",
    tipoCorreo: "generico",
  };

  it("es breve, dice que es el único, recuerda la gratuidad y el cierre", () => {
    const m = construirRecordatorio(proceso, empresa);
    expect(m.asunto).toBe(
      "Recordatorio: CMA-005-2026, interventoría en Uribia (La Guajira) — cierra el 14 de diciembre de 2026"
    );
    expect(m.texto).toContain("Hace unos días le escribimos");
    expect(m.texto).toContain("1.209.989.134 COP");
    expect(m.texto).toContain("14 de diciembre de 2026, 10:00");
    expect(m.texto).toContain("único recordatorio");
    expect(m.texto).toContain(AVISO_GRATUITO);
    expect(m.texto).toContain("responda BAJA");
    expect(m.texto).toContain("Municipio de Uribia");
    expect(m.texto.length).toBeLessThan(1500);
  });
});
