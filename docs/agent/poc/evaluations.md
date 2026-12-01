# AG-01 · Candidatas y evaluaciones

Proceso: `CO1.REQ.11443426` (ver `process.md`). Datos: contratos de SECOP II (`jbjy-vk9h`) consultados
el 2026-12-01. Evidencias por id en `evidence.jsonl`; tabla completa en `candidates.csv`.

## 1. Cómo se eligieron las diez

1. **Universo:** contratos de SECOP II con `tipo_de_contrato = 'Interventoría'`, proveedor con NIT,
   objeto de agua (acueducto, alcantarillado, agua potable, planta de tratamiento, PTAP, PTAR,
   saneamiento), más de 100 M COP. Tres consultas: PTAP en todo el país, agua en todo el país y agua en
   la región Caribe. Se unieron 28 NIT.
2. **Excluidos:** consorcios y uniones temporales (son entidades distintas y no hay fuente oficial de
   sus integrantes, SPEC §6.1), personas naturales y cualquier campo de representante legal.
3. **Afinidad provisional** con los pesos del SPEC §8.1, calculada solo con datos de SECOP:

| Dimensión | Peso | Cómo se midió | Límite |
|---|---|---|---|
| Especialidad | 30 | Nº de interventorías de agua (tope en 5) | No distingue interventoría de obra de la de estudios |
| Experiencia | 25 | Mayor interventoría de agua / presupuesto del proceso (tope 1) | Valor contratado, no ejecutado ni certificado |
| Similitud técnica | 20 | Al menos una interventoría con PTAP o planta de agua potable | Binario |
| Geografía | 10 | 10 si La Guajira, 6 si región Caribe | Sede de la entidad contratante, no lugar de obra |
| Recencia | 10 | Último año con interventoría de agua (lineal a 5 años) | Contratos sin fecha cuentan como desconocidos |
| Institucional | 5 | Algún contrato con municipio, gobernación o departamento | — |

**No es una probabilidad de ganar ni un requisito habilitante.** Los pesos no están calibrados.

## 2. Las diez candidatas

| # | NIT | Razón social en SECOP | Interv. agua | Con PTAP | Caribe | Mayor interv. agua | Último año | Afinidad |
|---|---|---|---|---|---|---|---|---|
| 1 | 800176931 | MANOV INGENIERIA SAS | 4 | 2 | 1 | 1.389 M | 2023 | 84,0 |
| 2 | 800190821 | CONCEP S.A.S. | 3 | 1 | 2 | 712 M | 2026 | 73,7 |
| 3 | 830515396 | PROYECTOS URBANOS Y CONSTRUCCIONES DEL CARIBE S.A.S. | 3 | 1 | 1 | 560 M | 2026 | 70,6 |
| 4 | 900596808 | M&M | 3 | 1 | 0 | 1.067 M | 2026 | 70,0 |
| 5 | 800193121 | INVERSIONES Y OBRAS JEMMFA | 6 | 2 | 0 | 139 M | 2026 | 67,9 |
| 6 | 900113028 | INGEBIOSOC S.A.S BIC | 5 | 2 | 0 | 285 M | 2024 | 66,9 |
| 7 | 830091774 | H2O CONSULTING SAS | 7 | 0 | 0 | 1.285 M | 2026 | 65,0 |
| 8 | 890104625 | ECOVIAS SAS | 4 | 0 | 3 | 3.158 M | 2023 | 64,0 |
| 9 | 800113604 | INGENIEROS & ARQUITECTOS CONSTRUCTORES S.A.S | 9 | 2 | 0 | 133 M | 2026 | 62,7 |
| 10 | 901383717 | GNG SERVICIOS DE INGENIERIA S.A.S. | 6 | 0 | 6 | 913 M | 2022 | 61,9 |

**Identidad:** las diez quedan en **E2** (identidad y actividad según SECOP). Ninguna llegó a E1
confirmada fuera de SECOP: las búsquedas web devolvieron directorios de terceros (EMIS,
ConnectAmericas) que coinciden en nombre y ciudad pero no muestran el NIT, y ningún sitio
corporativo propio. La n.º 4 («M&M») tiene un nombre demasiado genérico para cualquier contraste.

**Observaciones del ranking que una persona debe revisar:**
- **INGOSER SAS (NIT 900808636)** quedó en el puesto 13 (58,8) y es **la única con tres interventorías
  de agua en La Guajira**. Con más peso para la geografía entraría entre las diez. Los pesos deciden y
  no están calibrados.
- La experiencia PTAP de la n.º 5 es de **interventoría a estudios y diseños**, no a construcción.
- La n.º 6 tiene además contratos de obra y de operación de PTAR: es constructora y operadora además
  de interventora; puede tener conflicto de rol según el pliego.

## 3. Evaluación de las tres primeras

Veredicto común (SPEC §8.3): el proceso está abierto, no hay contradicciones materiales y **no hay
requisitos identificados** porque el pliego no está disponible. Una lista vacía no permite un veredicto
favorable: **`INSUFFICIENT_INFORMATION`**, con `coverageUnknown = true`.

Lo que hay que comprobar en el pliego, para las tres por igual, va por categorías del SPEC. Estas
categorías son las habituales en un concurso de méritos de interventoría; **no** son requisitos leídos
de este pliego:

| Categoría | Qué buscar en el pliego | Fuente para la empresa |
|---|---|---|
| LEGAL | Capacidad jurídica, inhabilidades, forma de participación (individual, consorcio) | Certificado de existencia, declaraciones |
| DOCUMENTARY | RUP vigente y clasificación (el proceso usa UNSPSC 81101500) | RUP |
| EXPERIENCE | Experiencia específica en interventoría de PTAP o acueducto: número de contratos, valor en SMMLV, si cuenta adjudicado, ejecutado o liquidado | Certificaciones, actas de liquidación |
| FINANCIAL / ORGANIZATIONAL | Indicadores y su fórmula, año de corte | Estados financieros, RUP |
| PERSONNEL | Director, residentes, especialistas: profesión, experiencia, dedicación | Hojas de vida |
| TEMPORAL | Hora y lugar de cierre (la fuente dice 10:00) | Pliego y adendas |

### 3.1 MANOV INGENIERIA SAS · NIT 800176931 · afinidad 84,0

- **Por qué aparece:** interventoría a la construcción del tanque elevado de 1.000 m³ en la PTAP
  Concorde y obras asociadas, Departamento del Atlántico, 1.389 M COP, firmada el 2023-05-15
  (`ev-0014`, `CO1.PCCNTR.4927863`); interventoría a los diseños de modernización de la PTAP Tibitoc
  para la EAAB, 331 M (`ev-0017`, sin fecha de firma en la fuente); otras dos interventorías para la
  EAAB (`ev-0015`, `ev-0016`).
- **Desglose:** especialidad 24 · experiencia 25 · similitud 20 · geografía 6 · recencia 4 ·
  institucional 5.
- **Incertidumbres:** el contrato de la PTAP Concorde figura «Suspendido» en SECOP (estado
  administrativo; no dice nada del avance ni de la calidad). Su última interventoría de agua fechada
  es de 2023. Un documento de 2022 de un tercero la nombra «Manov Ingeniería **Ltda.**» (`ev-0018`):
  puede ser una transformación societaria, pero hay que confirmarlo en RUES.
- **Veredicto:** `INSUFFICIENT_INFORMATION`. Es la que más se parece por experiencia en PTAP y por
  cuantía.

### 3.2 CONCEP S.A.S. · NIT 800190821 · afinidad 73,7

- **Por qué aparece:** interventoría para la **construcción de una PTAP** y la mejora del acueducto
  del centro poblado Tumbabarreto (Riosucio, Caldas), ENTerritorio, 295 M, 2018 (`ev-0022`,
  `CO1.PCCNTR.445302`): es la experiencia más parecida al objeto de Uribia (interventoría a la
  construcción de una PTAP rural). Además, dos interventorías recientes de acueducto en el Atlántico:
  Luruaco, 712 M, 2026 (`ev-0020`), y conducción de agua potable a Galapa, 433 M, 2025 (`ev-0021`).
- **Desglose:** especialidad 18 · experiencia 14,7 · similitud 20 · geografía 6 · recencia 10 ·
  institucional 5.
- **Incertidumbres:** sin presencia web localizable (`ev-0023`); los dos contratos del Atlántico
  figuran «Suspendido» en SECOP. Su mayor contrato de agua es el 59 % del presupuesto del proceso: si
  el pliego pide experiencia por valor igual o superior, puede no bastar sola.
- **Veredicto:** `INSUFFICIENT_INFORMATION`. La similitud técnica es la mejor de las tres.

### 3.3 PROYECTOS URBANOS Y CONSTRUCCIONES DEL CARIBE S.A.S. · NIT 830515396 · afinidad 70,6

- **Por qué aparece:** interventoría a la construcción de acueductos comunitarios en Buenavista y San
  Antonio del Río, Municipio de Plato (Magdalena), 560 M, firmada el 2026-11-19 (`ev-0025`):
  acueductos rurales en la región Caribe. Interventoría a la optimización del acueducto y la PTAP de la
  vereda El Paraíso, Barbosa (Antioquia), 110 M, 2023, terminado (`ev-0027`). Reubicación de bocatoma
  en Ubaque (`ev-0026`).
- **Desglose:** especialidad 18 · experiencia 11,6 · similitud 20 · geografía 6 · recencia 10 ·
  institucional 5.
- **Incertidumbres:** un directorio de terceros la sitúa en Cartagena (`ev-0028`), sin NIT. El
  contrato de Plato acaba de firmarse: puede estar ocupando a su equipo durante el plazo de este
  proceso (el pliego dirá si eso importa).
- **Veredicto:** `INSUFFICIENT_INFORMATION`.

## 4. Revisión humana

Nada de lo anterior lo ha revisado todavía una persona. El ranking, las tres evaluaciones y los
borradores esperan la revisión del propietario.
