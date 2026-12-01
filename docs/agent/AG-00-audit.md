# AG-00 — Auditoría técnica para AquaLicita Agent

**Fecha:** 2026-12-01 (hora de Colombia). **Rama:** `ccr-de279695-jrsikq`.
**Base auditada:** `main` = `4b295c0` (#189), que es también lo que sirve producción
(deployment de Vercel `dpl_4qSi7q8pATXMVZfhrrTqLwjjEfso`, comprobado en solo lectura).
**Referencia:** `docs/agent/SPEC-v0.4.md` (copia del SPEC recibido). Complementa la auditoría
general del mismo día (`docs/auditoria/2026-12-01-*.md`); no la repite.

Etiquetas: `CÓDIGO` leído en el árbol · `LOCAL` ejecutado aquí · `PROD` observado en producción en
solo lectura · `DOC` dicho por un documento del repo · `NO_VERIF`.

## 1. Conclusión

1. **Lo que el agente necesita leer ya existe y funciona**: datos canónicos de procesos y contratos,
   reglas de «recibe ofertas» y etapa, Ficha Viva, extractor de pliegos con cuota, perfil de empresa
   con identidad desde la sesión, consentimiento y auditoría `ci_*`, correo por Resend con
   verificación de firmas Svix. Nada de eso hay que reconstruir.
2. **Lo que el agente necesita escribir no existe**: cola persistente de trabajos, evidencia,
   candidatos no registrados, informes de elegibilidad, aprobaciones, outbox, permisos por canal,
   WhatsApp y un rol de operador/administrador. Todo es nuevo y pasa por ADR (AG-02).
3. **El cuello de botella es documental, no de código.** El portal de SECOP II rechaza desde el
   servidor (403 del firewall de Azure), y la descarga de archivos también. Existe un inventario
   abierto de documentos (`dmgg-8hin`) que el repo no usa, pero no permite bajar los PDF. Sin pliego,
   ningún veredicto puede pasar de `INSUFFICIENT_INFORMATION` (SPEC §8.3).
4. **La identidad empresarial fuera de SECOP no se pudo confirmar** con búsqueda web: ningún sitio
   corporativo ni directorio público muestra el NIT. Hace falta una fuente registral (RUES) por un
   canal autorizado.
5. **Comunicaciones externas: bloqueadas por diseño y por requisitos** (permiso por canal, revisión
   jurídica, cuenta de WhatsApp Business inexistente). Correcto para esta fase.

## 2. Inventario reutilizable

| Necesidad del SPEC | Pieza existente | Decisión | Evidencia |
|---|---|---|---|
| Procesos canónicos y «recibe ofertas» | `condicionAbierto()` (`src/lib/secop/`), espejo `recibeOfertas()` (`estados-abierto.ts`) | **Reutilizar** para `OPEN_VERIFIED` | `CÓDIGO`, CLAUDE.md |
| Etapa del proceso | `etapaDeProceso()` (`src/lib/secop/etapa.ts`, pura) | **Reutilizar** para `CLOSED`/adjudicado/en ejecución | `CÓDIGO` |
| `UPCOMING_VERIFIED` | No existe. Socrata trae `fase` y `estado_resumen` (p. ej. «Presentación de observaciones») y hay procesos de «Manifestación de interés» con su propio `id` | **Crear** con reglas explícitas; no deducir de `fase` sin medirlo | `PROD` datos abiertos |
| Fecha y hora de cierre | El repo guarda `fecha_recepcion` como DATE; la ficha dice «hora no publicada». La fuente trae `2026-12-14T10:00:00.000` sin zona | **Adaptar**: `getVerifiedDeadline` debe conservar el valor original y su precisión (SPEC §5.1) sin cambiar el contrato DATE actual | `PROD` ficha y `p6dx-8zbt` |
| Ficha Viva | `/licitaciones/[slug]`, ISR 72 h (`page.tsx:43`) | **Reutilizar** como fuente de `ProcessSnapshot`; leer las funciones de servidor, no el HTML | `CÓDIGO`, `PROD` |
| Cambios del proceso | `cambiosDeProceso` (hasta 20 eventos; «un cambio no es una adenda») | **Reutilizar** para `getProcessChanges` | CLAUDE.md |
| Contratos y adjudicatarios | Tablas `contrato`, `proveedor`; `comoSeContrato()` con la política NIT | **Reutilizar** para Company Intelligence; la política NIT ya excluye personas naturales | `CÓDIGO` |
| Historial por proveedor | `historialComparable()` (`src/lib/al/consulta/competidor.ts`), agrupa por `proveedor_key` | **Adaptar** (hoy recorta a tipo y departamento de una ficha) | `CÓDIGO` |
| Extractor de pliegos | `extractPliegoHybrid.ts` + `uploadPliego()` + cuota 5/24 h (`cuota.ts`) | **Reutilizar** por carga manual. Un trabajo interno **no** debe consumir ni eludir la cuota de una cuenta: necesita cuenta de servicio y presupuesto propios (decisión AG-02) | `CÓDIGO` |
| Requisitos estructurados | `requisitos_proceso` (cache) y `habilitacionGate` | **Adaptar**: el SPEC pide expresiones tipadas (`GTE/AND/OR…`) y estados `CONFLICT`; hoy hay 5 compuertas y `PASS/FAIL/UNKNOWN/NA` | `CÓDIGO`, `docs/CONDUCTA.md` §7 |
| Veredicto | `buildVerdict` / `aggregateVerdict` | **No mezclar**: el veredicto del agente (§8.3) es otro eje; no se reutiliza el `overall` público | `CÓDIGO` |
| Perfil de empresa | `src/lib/empresa/servicio.ts` (única puerta, `usuarioId` de sesión) | **Reutilizar** para empresas activadas. **No** sirve para candidatos descubiertos: exige cuenta | `CÓDIGO` |
| Taxonomía tecnológica | `src/lib/tecnologia/` v1.1-borrador | **Reutilizar con cautela**: precisión sin medir; orientada a suministro, no a especialidades de obra/interventoría | `DOC` §60 |
| Matching comercial | `src/lib/matching-comercial/` (afinidad 0–100, evidencia A–D, demanda) | **Adaptar** la separación; no está conectado a ninguna ruta | `CÓDIGO` (grep) |
| Talent | `src/lib/talent-intelligence/` | Útil para requisitos de personal (`PERSONNEL`); no conectado | `CÓDIGO` |
| Consentimiento | `ci_consentimiento` (append-only, `usuario_id` NOT NULL, finalidad solo `alertas_comerciales`) | **No sirve para prospectos** (exige cuenta). Crear `contact_permission` por destinatario y canal | `CÓDIGO` `src/lib/db/schema/comercial.ts:145` |
| Auditoría | `ci_auditoria` (inmutable por trigger, sin FK a usuario) | **Reutilizar** o extender con `actor_tipo='agente'` | `CÓDIGO` |
| Correo | Resend + webhook con Svix (`src/lib/al/notificacion/svix.ts`, `timingSafeEqual`) | **Reutilizar** el adaptador y la verificación; marketing va por Broadcasts con su consentimiento propio | `CÓDIGO`, CLAUDE.md |
| Alertas idempotentes | `envio_log` UNIQUE, `runDailyAlertas` | **Reutilizar el patrón** para el outbox | `CÓDIGO` |
| Cron | `/api/cron/tick` (Hobby: 2 crons, diario; 300 s) | **Limitación**: insuficiente para una cola con leases; evaluar worker aparte en AG-08 | `CÓDIGO`, `DOC` |
| Acceso | `src/lib/acceso/politica.ts` (`anonimo < gratis < pro`) | **Crear** el concepto de operador/admin: no existe ningún rol de administración | `CÓDIGO` (grep sin resultados) |
| Cola de trabajos | No existe (`SKIP LOCKED`, `lease` sin resultados) | **Crear** (AG-08) | `CÓDIGO` |
| WhatsApp | No existe | **Crear** adaptador (AG-10) | `CÓDIGO` |
| Banderas | `CI_COMERCIAL_HABILITADO` (`src/lib/comercial/habilitado.ts`, `=== "1"`) | **No tocar**; crear `AQ_AGENT_*` con el mismo patrón fail-closed | `CÓDIGO` |

## 3. Datos, migraciones y estado

| Hecho | Evidencia |
|---|---|
| Todas las tablas de `public` tienen RLS (40 con RLS y sin políticas; ninguna sin RLS) | `PROD` advisors de Supabase |
| `ci_empresa*`, `ci_consentimiento`, `ci_auditoria`, `ci_seguimiento`, `ci_contrato_*` existen en la base viva (aparecen en el advisor) | `PROD` |
| `ci_evidencia`, `ci_necesidad*`, `ci_coincidencia`, `representacion_proveedor`, `ci_consorcio_integrante`: **no existen** en la base viva (no aparecen en el advisor) ni en el esquema | `PROD` + `CÓDIGO` |
| Historial de migraciones de Supabase: 2 filas propias; el de Drizzle (`drizzle.__drizzle_migrations`) no se consultó; 0025/0026 sin fila propia según la doc | `PROD` parcial, `DOC` |
| `pliego_proceso`, `requisitos_proceso`, `documento` a 0 filas | `DOC`, **no recontado** (no se ejecutó SQL) |
| La conexión de la app es directa a Postgres y **ignora RLS**: el aislamiento entre empresas depende de cada `WHERE` | `CÓDIGO`, CLAUDE.md §4 |

**Riesgo de diseño:** como Drizzle se conecta con un rol que ignora RLS, las tablas del agente con
datos privados por empresa (`tenantId`) necesitan una sola puerta de acceso por tabla (como
`empresa/servicio.ts`) y pruebas A/B con base real, no solo RLS.

## 4. Fuentes y acceso a documentos (medido hoy)

| Fuente | Resultado | Uso permitido |
|---|---|---|
| `datos.gov.co` SODA — procesos `p6dx-8zbt` | 200; trae hora de recepción, fase, estado | Sí: complementar lagunas (hora, fase) sin duplicar la ingesta |
| `datos.gov.co` — contratos `jbjy-vk9h` | 200; agregaciones por NIT en segundos | Sí: historial de empresas. **No** leer campos de representante legal (el conjunto los trae: `nombre_representante_legal`, `identificaci_n_representante_legal`…) |
| `datos.gov.co` — archivos `dmgg-8hin` (2026) | 200; 37,9 M filas; cargado hasta 2026-11-26; **sin filas para un proceso publicado el 27** | Sí: inventario de documentos (nombre, tamaño, fecha, id). Contradice «no existe inventario público» de CLAUDE.md |
| `community.secop.gov.co` (ficha y `RetrieveFile`) | **403** del Azure Application Gateway desde este servidor | No: no eludir. Carga manual por operador o empresa |
| Búsqueda web | Funciona; directorios de terceros (EMIS, ConnectAmericas) sin NIT | Solo como indicio (`INFERENCE`), nunca identidad |
| RUES / Cámaras de Comercio | No consultado | Necesario para E1 por NIT; requiere canal autorizado |

**Proveedor web propuesto:** ninguno elegido. Para AG-04, comparar (a) búsqueda general como la usada
aquí, (b) RUES por un canal oficial o contrato, (c) solo SECOP + sitio corporativo declarado por la
empresa al activarse. Recomendación: (c) como base y (b) para confirmar NIT; (a) solo para descubrir
el dominio, que luego se verifica.

**Incompatibilidad con el SPEC:** `EvidenceKind` no tiene valor para directorios de terceros (EMIS,
ConnectAmericas). En la PoC se registraron como `INFERENCE`/`UNVERIFIED`. Propuesta: añadir
`THIRD_PARTY_DIRECTORY` en AG-02.

## 5. Matriz D01–D13

| D | Componente | Estado hoy | Prueba (SPEC §17) |
|---|---|---|---|
| D01 constructoras, consultoras, interventoras | `tipo_de_contrato` (Obra / Consultoría / Interventoría) en contratos | Datos disponibles | Clasificación de rol por contratos de la empresa |
| D02 SECOP + Internet | Ingesta existente + SODA + adaptador web | SECOP sí; web solo indicios | Fuentes verificables; SSRF bloqueado |
| D03 email + WhatsApp | Resend sí; WhatsApp no | Parcial | Outbox, firmas, dedup intercanal |
| D04 primera comunicación = oportunidad evaluada | Ficha Viva + evaluación | Bloqueado por pliego | Lista de requisitos vacía → sin veredicto favorable |
| D05 investigación autónoma, envío aprobado | No hay cola ni aprobación | Por crear | Aprobación de contenido anterior → bloqueo |
| D06 piloto gratuito | `politica.ts` sin `pro` activo | Compatible | — |
| D07 toda Colombia | Ingesta nacional | Compatible | — |
| D08 cuantía según capacidad | Rangos históricos por NIT (SODA) | Calculable; nunca como solvencia | Cuantía no actúa como compuerta |
| D09 abiertos y próximos | `condicionAbierto` sí; próximos no | Parcial | Próximo a abrir → preliminar |
| D10 todo el historial, prioriza reciente | SODA trae SECOP II (en la PoC, el contrato fechado más antiguo es de 2018; algunos sin fecha de firma); SECOP I no está en el repo | Parcial | Recencia parametrizable sin truncar |
| D11 socios con conexión autorizada | Sin integrantes de consorcio (no hay fuente oficial) | Bloqueado parcialmente | Consorcio sin integrantes → no atribuir |
| D12 alertas + resumen semanal | `alertas` existe pero apagado por interruptor | Parcial | Idempotencia por ventana y canal |
| D13 PoC 1 licitación + 10 empresas | Ver `docs/agent/poc/` | Hecha con bloqueos documentados | — |

## 6. Pruebas existentes

`npm test`: 230 archivos, 1.965 pruebas en verde; `lint`, `tsc`, `build` correctos
(`docs/auditoria/2026-12-01-pruebas.md`). Cubren reglas de abierto, etapa, ficha, cuota, empresa,
matching comercial y taxonomía. **No hay** pruebas de cola, outbox, permisos por canal, SSRF ni
aislamiento entre empresas con base real. El entorno local (`local:preparar`) no arranca como root
en este contenedor.

## 7. Riesgos de privacidad y cumplimiento

1. **Representantes legales y personas naturales** vienen en el mismo conjunto de contratos:
   seleccionar columnas explícitas siempre (`$select`), nunca `*`. Así se hizo en la PoC.
2. **Contacto no es permiso** (SPEC §11.2): la PoC no recogió correos ni teléfonos.
3. **Datos de terceros sobre empresas** (ventas, empleados en EMIS) no deben entrar al perfil ni a
   los mensajes: no son verificables y pueden ser inexactos.
4. **Consorcios**: muchas adjudicatarias de interventoría PTAP son consorcios con NIT propio; no se
   puede atribuir su experiencia a ninguna sociedad sin la fuente de integrantes.
5. **NIT mal formados** en la fuente (10 dígitos, con el dígito de verificación pegado, p. ej.
   `9020952844`): normalizar antes de deduplicar o se crearán identidades duplicadas.
6. Revisión jurídica (Ley 1581, Habeas Data, reglas de Meta) **antes** de cualquier envío.

## 8. Prerrequisitos de Email y WhatsApp

- **Email:** dominio y Resend operativos según la doc (§0 de PENDIENTES sigue abierto en lo de
  alertas); separar finalidad «oportunidad del agente» de alertas y de marketing; texto de baja y
  supresión global.
- **WhatsApp:** cuenta de WhatsApp Business Platform, número verificado, plantillas aprobadas,
  política de opt-in. **Nada de eso existe.** Sin opt-in, el envío se bloquea.

## 9. Presupuesto de la PoC

Coste directo: 0 (sin Gemini, sin envíos). Consultas: 14 a datos.gov.co, 10 búsquedas web,
lecturas anónimas a la web de producción. Detalle en `docs/agent/poc/run-metrics.json`.

## 10. Plan de PR actualizado

| PR | Cambio frente al SPEC |
|---|---|
| AG-02 | Añadir `THIRD_PARTY_DIRECTORY`; decidir cuenta de servicio para el extractor; normalización de NIT; rol de operador en `politica.ts` |
| AG-03 | Usar `p6dx-8zbt` para la hora de cierre y la fase; definir `UPCOMING_VERIFIED` con reglas medidas |
| AG-05 | **Adelantar el inventario de documentos** con `dmgg-8hin` (existe y es abierto); la descarga sigue siendo manual |
| AG-04 | Requiere decisión sobre RUES antes de empezar |
| AG-08 | Medir si `tick` (300 s, diario) basta; probablemente no |
| AG-10 | Bloqueado hasta cuenta de WhatsApp y revisión jurídica |

El resto de la secuencia del SPEC §16 se mantiene. **Puerta:** no se empieza AG-02 sin aprobación.
