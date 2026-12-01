# AG-01 · Proceso elegido

**Consulta:** 2026-12-01, entre 05:15 y 06:00 (hora de Colombia). Fuentes: datos abiertos de SECOP II
(`p6dx-8zbt`) y la Ficha Viva de AquaLicita en producción. Evidencias `ev-0001` a `ev-0012` en
`evidence.jsonl`.

## Criterio de selección

Se buscaron en `p6dx-8zbt` procesos con «planta de tratamiento de agua potable» o «PTAP» en el nombre
o la descripción y recepción de ofertas desde el 2026-12-07 (al menos seis días de margen). Salieron
seis:

| Proceso | Entidad | Objeto (resumen) | Presupuesto | Recepción | Motivo para descartarlo |
|---|---|---|---|---|---|
| CO1.REQ.11398084 / 11439624 | Tauramena (Casanare) | Rehabilitación PTAP | 256 M | 7 dic | Dos registros del mismo `SAMT-SI-013-2026`, uno en «Evaluación» con recepción futura: contradicción de estado |
| CO1.REQ.11424281 | Curití (Santander) | Mantenimiento PTAP | 150 M | 10 dic | Válido; menor cuantía y menos margen |
| CO1.REQ.11421200 | Hacarí (N. Santander) | `HA-SA-018-2026` | 110 M | 10 dic | Objeto publicado = solo un código |
| **CO1.REQ.11443426** | **Uribia (La Guajira)** | **Interventoría a la construcción de una PTAP** | **1.210 M** | **14 dic** | **Elegido** |
| CO1.REQ.11424714 | Uribia | Encargo fiduciario de la misma PTAP | 1 M | 17 dic | No es obra ni interventoría |

Se eligió el de Uribia porque es PTAP, porque su modalidad (concurso de méritos) se decide por
experiencia y equipo, que es justo lo que la PoC puede contrastar con datos de SECOP, porque
corresponde a un rol aprobado en D01 (interventora) y porque deja el mayor margen hasta el cierre.

## Ficha

| Campo | Valor | Fuente |
|---|---|---|
| Identificador | `CO1.REQ.11443426` (portafolio `CO1.BDOS.11250673`, aviso `CO1.NTC.11295397`) | `p6dx-8zbt` |
| Referencia | CMA-005-2026 | `ev-0001` |
| Entidad | Municipio de Uribia, NIT 892115155 · Oficina de Contratación | `ev-0002` |
| Objeto | Interventoría técnica, administrativa, financiera, contable, jurídica y ambiental a la construcción de la PTAP en la comunidad de Yosuipachón, corregimiento de Cardón, Uribia, La Guajira | `p6dx-8zbt` |
| Modalidad | Concurso de méritos abierto (Ley 1150 de 2007) | `ev-0003` |
| Tipo de contrato | Interventoría · UNSPSC 81101500 | `ev-0004`, `ev-0010` |
| Presupuesto oficial | 1.209.989.134 COP | `ev-0005` |
| Duración | 14 meses | `ev-0006` |
| Publicación | 2026-11-27 | `ev-0009` |
| Recepción de ofertas | `2026-12-14T10:00:00.000` en la fuente, **sin zona horaria**. Se trata como hora legal de Colombia por la práctica de SECOP, **por verificar** en el pliego | `ev-0007` |
| Estado en la fuente | Publicado · fase «Presentación de observaciones» | `ev-0008` |
| Estado del agente (SPEC §5.1) | `OPEN_VERIFIED`: recepción futura y fuentes consistentes (datos abiertos y Ficha Viva) | `ev-0011` |
| Ficha Viva | Recibe ofertas; cierre 14 dic 2026 («hora no publicada»); presupuesto coincidente; un cambio detectado el 30 nov 06:59 (publicación) | `ev-0011` |
| Pliego y anexos | **`DOCUMENT_UNAVAILABLE`** | `ev-0012` |

Enlaces: [Ficha Viva](https://aqualicita.com/licitaciones/interventoria-tecnica-administrativa-financiera-contable-juridica-y-ambiental-a--CO1.REQ.11443426) ·
[SECOP II](https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=CO1.NTC.11295397).

## Documentos

- El portal de SECOP II responde **403** (Azure Application Gateway) desde el servidor, tanto la
  ficha como `RetrieveFile`. No se intentó eludirlo.
- El inventario abierto de archivos (`dmgg-8hin`) está cargado hasta el **2026-11-26** y el proceso se
  publicó el 27: todavía no lista sus documentos. Volver a consultar en unos días.
- Consecuencia: no hay requisitos identificados; la cobertura es desconocida (`coverageUnknown=true`).

## Diferencia observada entre fuentes

La fuente trae la hora (10:00) y AquaLicita muestra «hora no publicada», porque guarda la fecha como
DATE. Es una decisión documentada del repo, no un error; pero el agente necesita la hora para
`getVerifiedDeadline`, con su precisión y la advertencia de zona.
