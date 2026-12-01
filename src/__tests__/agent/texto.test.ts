import { describe, expect, it } from "vitest";
import {
  enMayusculas,
  fraseLegible,
  nombrePropio,
  sinAlcancesDeInterventoria,
} from "@/src/lib/agent/email/texto";

describe("fraseLegible", () => {
  it("pasa a frase el objeto de la PTAP de Uribia conservando siglas y lugares", () => {
    expect(
      fraseLegible(
        "INTERVENTORÍA TÉCNICA; ADMINISTRATIVA A LA CONSTRUCCIÓN DE PLANTA DE TRATAMIENTO DE AGUA POTABLE (PTAP) EN LA COMUNIDAD DE YOSUIPACHON; CORREGIMIENTO DE CARDÓN; MUNICIPIO DE URIBIA; DEPARTAMENTO DE LA GUAJIRA"
      )
    ).toBe(
      "Interventoría técnica, administrativa a la construcción de planta de tratamiento de agua potable (PTAP) en la comunidad de Yosuipachon, corregimiento de Cardón, municipio de Uribia, departamento de La Guajira"
    );
  });
  it("respeta departamentos compuestos y sin tilde en la fuente", () => {
    expect(fraseLegible("ACUEDUCTO DE LURUACO - DEPARTAMENTO DEL ATLANTICO")).toBe(
      "Acueducto de luruaco - departamento del Atlántico"
    );
    expect(fraseLegible("REDES EN EL MUNICIPIO DE YUMBO; VALLE DEL CAUCA")).toBe(
      "Redes en el municipio de Yumbo, Valle del Cauca"
    );
  });
  it("no toca un texto que ya viene en mayúsculas y minúsculas", () => {
    expect(fraseLegible("Mejoramiento del acueducto en Cali")).toBe(
      "Mejoramiento del acueducto en Cali"
    );
  });
  it("no convierte palabras comunes en nombres de lugar", () => {
    expect(fraseLegible("CUMPLIR LA META DE COBERTURA")).toBe("Cumplir la meta de cobertura");
  });
});

describe("nombrePropio", () => {
  it.each([
    ["MUNICIPIO DE URIBIA", "Municipio de Uribia"],
    ["DEPARTAMENTO DEL ATLANTICO**", "Departamento del Atlántico"],
    [
      "EMPRESAS PÚBLICAS DE CUNDINAMARCA S.A. E.S.P.",
      "Empresas Públicas de Cundinamarca S.A. E.S.P.",
    ],
    ["ENTerritorio S.A", "ENTerritorio S.A"],
    ["VALLECAUCANA DE AGUAS S.A. E.S.P", "Vallecaucana de Aguas S.A. E.S.P"],
  ])("%s → %s", (a, b) => expect(nombrePropio(a)).toBe(b));
});

describe("sinAlcancesDeInterventoria", () => {
  it("quita la enumeración de alcances", () => {
    expect(
      sinAlcancesDeInterventoria(
        "Interventoría técnica, administrativa, financiera, contable, jurídica y ambiental a las obras de construcción del tanque"
      )
    ).toBe("Interventoría a las obras de construcción del tanque");
    expect(
      sinAlcancesDeInterventoria(
        "Interventoría integral: técnica, administrativa para la optimización"
      )
    ).toBe("Interventoría para la optimización");
  });
  it("normaliza «Realizar la interventoría…» y la palabra pegada de SECOP", () => {
    expect(
      sinAlcancesDeInterventoria(
        "Realizar la interventoría técnica, administrativa, financiera y ambientales de las obras publicas"
      )
    ).toBe("Interventoría de las obras publicas");
    expect(
      sinAlcancesDeInterventoria("Interventoríatécnica, administrativa, ambiental para el contrato")
    ).toBe("Interventoría para el contrato");
  });
  it("deja intacto lo que no es una interventoría", () => {
    expect(sinAlcancesDeInterventoria("Consultoría técnica para diseños")).toBe(
      "Consultoría técnica para diseños"
    );
  });
});

describe("enMayusculas", () => {
  it("detecta textos de SECOP en mayúsculas", () => {
    expect(enMayusculas("OBRA DE ACUEDUCTO")).toBe(true);
    expect(enMayusculas("Obra de acueducto")).toBe(false);
    expect(enMayusculas("ABC")).toBe(false);
  });
});
