/**
 * Legibilidad de los textos de SECOP en los correos del agente. SECOP publica
 * objetos y entidades casi siempre en MAYÚSCULAS y con «;» donde iría una coma.
 * Aquí se pasan a frase normal sin perder siglas ni nombres de lugar.
 *
 * Solo se toca un texto que está mayoritariamente en mayúsculas: lo que ya viene
 * en mayúsculas y minúsculas («ENTerritorio S.A») se deja como está.
 */

/** Siglas que deben seguir en mayúsculas. */
const SIGLAS = [
  "PTAP",
  "PTAR",
  "PTARD",
  "EBAP",
  "EBAR",
  "SECOP",
  "COP",
  "ESP",
  "E.S.P.",
  "E.S.P",
  "SAS",
  "S.A.S.",
  "S.A.S",
  "S.A.",
  "S.A",
  "NIT",
  "RUP",
  "EAAB",
  "EPM",
  "UNSPSC",
  "SGP",
  "PDA",
  "D.C.",
  "BIC",
  "II",
  "III",
  "IV",
];

/** Departamentos y distritos con su grafía correcta. */
const LUGARES = [
  "Amazonas",
  "Antioquia",
  "Arauca",
  "Atlántico",
  "Bolívar",
  "Boyacá",
  "Caldas",
  "Caquetá",
  "Casanare",
  "Cauca",
  "Cesar",
  "Chocó",
  "Córdoba",
  "Cundinamarca",
  "Guainía",
  "Guaviare",
  "Huila",
  "La Guajira",
  "Magdalena",
  "Nariño",
  "Norte de Santander",
  "Putumayo",
  "Quindío",
  "Risaralda",
  "San Andrés",
  "Santander",
  "Sucre",
  "Tolima",
  "Valle del Cauca",
  "Vaupés",
  "Vichada",
  "Bogotá",
  "Barranquilla",
  "Cartagena",
  "Cali",
  "Medellín",
];

/** Tras estas palabras viene el nombre propio de un lugar. */
const MARCADOR_LUGAR =
  /\b(municipio|corregimiento|comunidad|vereda|centro poblado|barrio|cabecera municipal|distrito)( de| del)? /gi;

const CONECTORES = new Set(["de", "del", "la", "las", "los", "el", "y", "e", "en", "a", "al"]);

const sinTildes = (x: string) => x.normalize("NFD").replace(/[̀-ͯ]/g, "");
const escRe = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** ¿Está el texto mayoritariamente en mayúsculas? */
export function enMayusculas(texto: string): boolean {
  const letras = texto.replace(/[^A-Za-zÁÉÍÓÚÑÜáéíóúñü]/g, "");
  if (letras.length < 4) return false;
  const mayus = letras.replace(/[^A-ZÁÉÍÓÚÑÜ]/g, "").length;
  return mayus / letras.length > 0.7;
}

const capitalizar = (w: string) => (w ? w[0].toLocaleUpperCase("es") + w.slice(1) : w);

function restaurarSiglas(t: string): string {
  let r = t;
  for (const s of SIGLAS) {
    const patron = new RegExp(`(^|[^\\p{L}])(${escRe(s.toLowerCase())})(?=$|[^\\p{L}])`, "giu");
    r = r.replace(patron, (_, antes) => `${antes}${s}`);
  }
  return r;
}

function restaurarLugares(t: string): string {
  let r = t;
  for (const l of LUGARES) {
    const patron = new RegExp(
      `(^|[^\\p{L}])(${escRe(sinTildes(l).toLowerCase())}|${escRe(l.toLowerCase())})(?=$|[^\\p{L}])`,
      "giu"
    );
    r = r.replace(patron, (_, antes) => `${antes}${l}`);
  }
  // Nombre propio tras «municipio de», «vereda», «comunidad de»…: hasta un signo o conector.
  return r.replace(
    new RegExp(`${MARCADOR_LUGAR.source}([\\p{L}\\s]+)`, "giu"),
    (todo: string, _m: string, _d: string, nombre: string) => {
      const prefijo = todo.slice(0, todo.length - nombre.length);
      let parar = false;
      const palabras = nombre.split(" ").map((w, i) => {
        if (parar || !w) return w;
        if (i > 0 && CONECTORES.has(w.toLowerCase())) {
          parar = true;
          return w;
        }
        return capitalizar(w);
      });
      return prefijo + palabras.join(" ");
    }
  );
}

/** «INTERVENTORÍA A LA PTAP DE URIBIA; LA GUAJIRA» → «Interventoría a la PTAP de Uribia, La Guajira». */
export function fraseLegible(texto: string): string {
  const limpio = texto
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\s*;\s*/g, ", ");
  if (!enMayusculas(limpio)) return limpio;
  const minus = limpio.toLocaleLowerCase("es");
  return capitalizar(restaurarSiglas(restaurarLugares(minus)));
}

/** Nombre de entidad o empresa: cada palabra con mayúscula, salvo conectores y siglas. */
export function nombrePropio(texto: string): string {
  const limpio = texto.trim().replace(/\*+$/, "").replace(/\s+/g, " ");
  if (!enMayusculas(limpio)) return limpio;
  const palabras = limpio
    .toLocaleLowerCase("es")
    .split(" ")
    .map((w, i) => (i > 0 && CONECTORES.has(w) ? w : capitalizar(w)));
  return restaurarSiglas(restaurarLugares(palabras.join(" ")));
}

/**
 * Quita la enumeración de alcances que encabeza casi toda interventoría
 * («técnica, administrativa, financiera, contable, jurídica y ambiental») para
 * que quede lo que se vigiló.
 */
export function sinAlcancesDeInterventoria(texto: string): string {
  return (
    texto
      // «Realizar (la) interventoría…», «Contratar la interventoría…» → «Interventoría…»
      .replace(
        /^(realizar|contratar|prestar)\s+(la\s+|el servicio de\s+)?(?=interventor[ií]a)/i,
        ""
      )
      // SECOP a veces pega la palabra siguiente: «Interventoríatécnica»
      .replace(/^(interventor[ií]a)(?=[a-záéíóúñ])/i, "$1 ")
      .replace(
        /^(interventor[ií]a)\s+((integral|t[eé]cnica|administrativa|financiera|contable|jur[ií]dica|ambientale?s?|social|legal|de control presupuestal|y|e)[\s,;:]*)+/i,
        (_, palabra: string) => `${palabra} `
      )
      .replace(/^interventor[ií]a/i, (m) => m[0].toUpperCase() + m.slice(1))
  );
}
