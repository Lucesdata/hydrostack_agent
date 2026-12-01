import { describe, expect, it } from "vitest";
import {
  cierreComoInstante,
  claveIdempotencia,
  clasificarCorreo,
  hashMensaje,
  puedeEnviar,
  type CondicionesEnvio,
} from "@/src/lib/agent/email/politica";
import {
  AVISO_GRATUITO,
  construirPrimerCorreo,
  construirRespuestaInteres,
  formatoCierre,
  formatoCop,
} from "@/src/lib/agent/email/mensajes";
import type { EmpresaCorreo, ProcesoCorreo } from "@/src/lib/agent/email/tipos";

const proceso: ProcesoCorreo = {
  id: "CO1.REQ.11443426",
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
  urlSecop: "https://community.secop.gov.co/x",
  urlFicha: "https://aqualicita.com/licitaciones/x--CO1.REQ.11443426",
};
const empresa: EmpresaCorreo = {
  nit: "800190821",
  razonSocial: "CONCEP S.A.S.",
  correo: "comercial@concep.com.co",
  tipoCorreo: "generico",
};
const antecedente = {
  idContrato: "CO1.PCCNTR.445302",
  entidad: "ENTerritorio S.A",
  departamento: null,
  anio: 2018,
  objeto: "INTERVENTORÍA PARA LA CONSTRUCCIÓN DE LA PTAP TUMBABARRETO",
};

describe("clasificarCorreo", () => {
  it.each([
    ["comercial@concep.com.co", "generico"],
    ["licitaciones@ecoviasas.com", "generico"],
    ["Contacto@Empresa.COM", "generico"],
    ["juan.perez@empresa.com", "posible_personal"],
    ["info.empresa@gmail.com", "dominio_publico"],
    ["no es correo", "invalido"],
    ["", "invalido"],
    [null, "invalido"],
  ])("%s → %s", (c, esperado) => expect(clasificarCorreo(c as string)).toBe(esperado));
});

describe("cierreComoInstante", () => {
  it("lee la hora de la fuente como hora de Colombia (UTC−5)", () => {
    expect(cierreComoInstante("2026-12-14T10:00:00.000")?.toISOString()).toBe(
      "2026-12-14T15:00:00.000Z"
    );
  });
  it("con solo fecha toma el final del día en Colombia, sin inventar una hora temprana", () => {
    expect(cierreComoInstante("2026-12-14")?.toISOString()).toBe("2026-12-15T04:59:59.000Z");
  });
  it("sin dato o con basura devuelve null", () => {
    expect(cierreComoInstante(null)).toBeNull();
    expect(cierreComoInstante("mañana")).toBeNull();
  });
});

describe("hash e idempotencia", () => {
  it("el hash cambia con cualquier cambio de texto o destinatario", () => {
    const a = hashMensaje("a@x.co", "s", "t");
    expect(hashMensaje("A@X.co ", "s", "t")).toBe(a);
    expect(hashMensaje("b@x.co", "s", "t")).not.toBe(a);
    expect(hashMensaje("a@x.co", "s", "t2")).not.toBe(a);
  });
  it("la clave es estable para el mismo mensaje", () => {
    expect(claveIdempotencia("p", "n", "inicial", "h")).toBe(
      claveIdempotencia("p", "n", "inicial", "h")
    );
    expect(claveIdempotencia("p", "n", "respuesta", "h")).not.toBe(
      claveIdempotencia("p", "n", "inicial", "h")
    );
  });
});

describe("puedeEnviar", () => {
  const base: CondicionesEnvio = {
    banderaActiva: true,
    hashAprobado: "h",
    hashActual: "h",
    estadoApertura: "Abierto",
    cierreFuente: "2026-12-14T10:00:00.000",
    ahora: new Date("2026-12-01T12:00:00Z"),
    suprimido: false,
    yaEnviado: false,
    envioAmbiguo: false,
    tipoCorreo: "generico",
    personalRevisado: false,
    identidadCoincide: true,
    identidadRevisada: false,
  };
  it("envía cuando todo está en orden", () => expect(puedeEnviar(base)).toEqual({ ok: true }));
  it.each<[string, Partial<CondicionesEnvio>]>([
    ["bandera apagada", { banderaActiva: false }],
    ["sin aprobación", { hashAprobado: null }],
    ["aprobación de otro contenido", { hashActual: "otro" }],
    ["dado de baja", { suprimido: true }],
    ["ya enviado", { yaEnviado: true }],
    ["envío ambiguo previo", { envioAmbiguo: true }],
    ["correo inválido", { tipoCorreo: "invalido" }],
    ["correo personal sin revisar", { tipoCorreo: "posible_personal" }],
    ["gmail sin revisar", { tipoCorreo: "dominio_publico" }],
    ["proceso cerrado", { estadoApertura: "Cerrado" }],
    ["sin fecha de cierre", { cierreFuente: null }],
    ["cierra en menos de 48 h", { ahora: new Date("2026-12-13T12:00:00Z") }],
    ["ya cerró", { ahora: new Date("2026-12-15T00:00:00Z") }],
  ])("bloquea: %s", (_, cambio) => expect(puedeEnviar({ ...base, ...cambio }).ok).toBe(false));
  it("un correo personal revisado sí puede salir", () =>
    expect(
      puedeEnviar({ ...base, tipoCorreo: "posible_personal", personalRevisado: true }).ok
    ).toBe(true));
});

describe("mensajes", () => {
  it("formatea pesos y cierre sin convertir zona", () => {
    expect(formatoCop("1209989134")).toBe("1.209.989.134 COP");
    expect(formatoCop("0")).toBeNull();
    expect(formatoCop(null)).toBeNull();
    expect(formatoCierre("2026-12-14T10:00:00.000")).toBe("14 de diciembre de 2026, 10:00");
    expect(formatoCierre("2026-12-14")).toBe("14 de diciembre de 2026");
  });

  it("el primer correo dice que es gratis, cita el contrato, no promete cumplir y ofrece la baja", () => {
    const m = construirPrimerCorreo(proceso, empresa, [antecedente]);
    expect(m.texto).toContain(AVISO_GRATUITO);
    expect(m.texto).toContain("entrenamiento");
    expect(m.texto).toContain("CO1.PCCNTR.445302");
    expect(m.texto).toContain("1.209.989.134 COP");
    expect(m.texto).toContain("14 de diciembre de 2026, 10:00");
    expect(m.texto).toContain("no podemos decirle si cumple");
    expect(m.texto).toContain("responda BAJA");
    expect(m.texto).not.toMatch(/\d+\s?%/);
    expect(m.asunto).toContain("CMA-005-2026");
  });

  it("sin antecedentes no hay correo", () => {
    expect(() => construirPrimerCorreo(proceso, empresa, [])).toThrow();
  });

  it("escapa el HTML del contenido de la fuente", () => {
    const m = construirPrimerCorreo({ ...proceso, objeto: "<script>x</script>" }, empresa, [
      antecedente,
    ]);
    expect(m.html).not.toContain("<script>");
    expect(m.html).toContain("&lt;script&gt;");
  });

  it("la respuesta ofrece evaluar el pliego, lista competidores sin la propia empresa y no promete ganar", () => {
    const m = construirRespuestaInteres(
      proceso,
      empresa,
      [
        { nit: "800190821", nombre: "CONCEP S.A.S.", procesos: 9, ultimoAnio: 2026 },
        { nit: "800176931", nombre: "MANOV INGENIERIA SAS", procesos: 2, ultimoAnio: 2023 },
      ],
      2022
    );
    expect(m.texto).toContain("Revisa el pliego");
    expect(m.texto).toContain(
      "MANOV INGENIERIA SAS (NIT 800176931): 2 procesos ganados, el último en 2023"
    );
    expect(m.texto).not.toContain("CONCEP S.A.S. (NIT 800190821)");
    expect(m.texto).toContain("No podemos prometerles la adjudicación");
    expect(m.texto).toContain(AVISO_GRATUITO);
  });

  it("sin competidores comparables lo dice en vez de inventar", () => {
    const m = construirRespuestaInteres(proceso, empresa, [], 2022);
    expect(m.texto).toContain("no encontramos en SECOP II suficientes adjudicaciones comparables");
  });

  it("es determinista: mismo dato, mismo hash", () => {
    const a = construirPrimerCorreo(proceso, empresa, [antecedente]);
    const b = construirPrimerCorreo(proceso, empresa, [antecedente]);
    expect(hashMensaje(empresa.correo, a.asunto, a.texto)).toBe(
      hashMensaje(empresa.correo, b.asunto, b.texto)
    );
  });
});

describe("identidad y recortes", () => {
  it("compara razones sociales sin forma societaria, tildes ni puntuación", async () => {
    const { mismaRazonSocial } = await import("@/src/lib/agent/email/politica");
    expect(mismaRazonSocial("CONCEP S.A.S.", "Concep SAS")).toBe(true);
    expect(mismaRazonSocial("INGEBIOSOC S.A.S BIC", "INGEBIOSOC SAS")).toBe(true);
    expect(mismaRazonSocial("ECOVIAS S.A.", "ECOVIAS SAS")).toBe(true);
    expect(
      mismaRazonSocial(
        "INGENIEROS & ARQUITECTOS CONSTRUCTORES S.A.S",
        "Ingenieros y Arquitectos Constructores SAS"
      )
    ).toBe(true);
    expect(mismaRazonSocial("GNG SERVICIOS DE INGENIERIA S.A.S.", "VECTRA CIVIL S.A.S")).toBe(
      false
    );
    expect(mismaRazonSocial("", "")).toBe(false);
  });

  it("bloquea si la razón social cambió y nadie lo revisó", () => {
    const c = {
      banderaActiva: true,
      hashAprobado: "h",
      hashActual: "h",
      estadoApertura: "Abierto",
      cierreFuente: "2026-12-14T10:00:00.000",
      ahora: new Date("2026-12-01T12:00:00Z"),
      suprimido: false,
      yaEnviado: false,
      envioAmbiguo: false,
      tipoCorreo: "generico" as const,
      personalRevisado: false,
      identidadCoincide: false,
      identidadRevisada: false,
    };
    expect(puedeEnviar(c).ok).toBe(false);
    expect(puedeEnviar({ ...c, identidadRevisada: true }).ok).toBe(true);
  });

  it("recorta en límite de palabra", async () => {
    const { recortar } = await import("@/src/lib/agent/email/mensajes");
    expect(recortar("UNO DOS TRES CUATRO", 100)).toBe("UNO DOS TRES CUATRO");
    expect(
      recortar("CONDUCCIÓN DE AGUA POTABLE DESDE EL TANQUE LA SIERRA HASTACABECERA MUNICIPAL", 60)
    ).toBe("CONDUCCIÓN DE AGUA POTABLE DESDE EL TANQUE LA SIERRA…");
  });
});

describe("captura de la Ficha Viva en el correo", () => {
  const captura = { contenido: Buffer.from("jpg-falso"), fecha: "1 de diciembre de 2026" };

  it("inserta la imagen enlazada a la ficha antes de los antecedentes, con su fecha", async () => {
    const { construirPrimerCorreo, CID_CAPTURA } = await import("@/src/lib/agent/email/mensajes");
    const m = construirPrimerCorreo(proceso, empresa, [antecedente], captura);
    expect(m.imagenes).toHaveLength(1);
    expect(m.imagenes?.[0].contentId).toBe(CID_CAPTURA);
    const iImg = m.html.indexOf(`src="cid:${CID_CAPTURA}"`);
    expect(iImg).toBeGreaterThan(0);
    expect(iImg).toBeLessThan(m.html.indexOf("Por qué pensamos"));
    expect(m.html).toContain(`<a href="${proceso.urlFicha}"><img`);
    expect(m.html).toContain("Vista de la Ficha Viva el 1 de diciembre de 2026");
    // El texto plano no cambia: la imagen es solo del HTML.
    expect(m.texto).toBe(construirPrimerCorreo(proceso, empresa, [antecedente]).texto);
  });

  it("sin captura no hay imagen", async () => {
    const { construirPrimerCorreo } = await import("@/src/lib/agent/email/mensajes");
    const m = construirPrimerCorreo(proceso, empresa, [antecedente]);
    expect(m.imagenes).toBeUndefined();
    expect(m.html).not.toContain("cid:");
  });

  it("otra imagen exige otra aprobación", () => {
    const sin = hashMensaje("a@x.co", "s", "t");
    const con = hashMensaje("a@x.co", "s", "t", [{ contenido: Buffer.from("uno") }]);
    const otra = hashMensaje("a@x.co", "s", "t", [{ contenido: Buffer.from("dos") }]);
    expect(con).not.toBe(sin);
    expect(otra).not.toBe(con);
    expect(hashMensaje("a@x.co", "s", "t", [])).toBe(sin);
  });
});
