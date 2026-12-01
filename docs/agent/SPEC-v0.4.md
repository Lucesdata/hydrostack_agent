# AquaLicita Agent — SPEC v0.4

**Fecha:** 2026-12-01  
**Repositorio:** https://github.com/Lucesdata/hydrostack_agent  
**Estado:** decisiones de producto aprobadas; diseño de ingeniería propuesto, sujeto a auditoría AG-00.  
**Destinatario:** Claude Code, responsable de implementar y verificar el módulo.  
**Modo inicial:** piloto gratuito, investigación de solo lectura y cero comunicaciones externas hasta autorización expresa.

## 0. Mandato de ejecución para Claude Code

Lee este documento completo, `CLAUDE.md`, `PENDIENTES.md`, `package.json`, los ADR, el SDD y los documentos de Commercial & Supply Intelligence. Inspecciona código, tests, migraciones, ramas y estado de trabajo antes de editar. Conserva cambios ajenos. El repositorio es exclusivamente AquaLicita; nunca mezcles Biosfera ni otros productos.

Comienza únicamente con AG-00 y AG-01 (auditoría y prueba de concepto de solo lectura). Entrega evidencias reales, limitaciones y propuesta de cambios; detente en la puerta de aprobación. No despliegues, no ejecutes migraciones vivas, no actives banderas, no envíes mensajes reales y no fusiones PR sin aprobación. No copies secretos, documentos privados o datos personales a git, logs, prompts o informes. No presupongas que disponer de código significa tener una funcionalidad operativa.

## 1. Decisiones vinculantes

| ID | Decisión |
|---|---|
| D01 | Constructoras, consultoras e interventoras |
| D02 | SECOP e investigación en Internet |
| D03 | Email y WhatsApp simultáneamente, con permisos independientes y coordinación para evitar duplicados |
| D04 | Primera comunicación: oportunidad real con evaluación personalizada |
| D05 | Investigación y preparación autónomas; aprobación humana de comunicaciones |
| D06 | Piloto gratuito sin monetización |
| D07 | Toda Colombia |
| D08 | Cuantía adaptada a la capacidad de cada empresa, no filtro mínimo global |
| D09 | Procesos abiertos y próximos a abrir; distinguir ambos estados |
| D10 | Todo el historial disponible, priorizando experiencia reciente sin excluir automáticamente la anterior |
| D11 | Identificar socios y facilitar conexiones autorizadas |
| D12 | Alertas relevantes y resumen semanal configurable |
| D13 | Primera PoC: una licitación real y diez empresas |

Todo lo demás (umbrales, pesos, tecnologías adicionales, calendario, tablas, rutas, proveedor web) es propuesta técnica, no decisión comercial aprobada. Registrar cambios mediante ADR y matriz de trazabilidad D01–D13.

## 2. Objetivo y alcance

Invertir el modelo de búsqueda: AquaLicita encuentra oportunidades, descubre empresas con antecedentes relevantes, explica el expediente mediante Ficha Viva, evalúa requisitos y ofrece un agente gratuito que trabaja para cada empresa sin exigir navegación cotidiana en la web. Discovery Agent trabaja para AquaLicita; Enterprise Agent trabaja para la empresa autorizada. Ambos comparten datos y servicios, no duplican bases de datos.

Incluye obras de agua potable, aguas residuales, saneamiento básico, redes, estaciones de bombeo, rehabilitación, operación, automatización, estudios, diseños, consultoría e interventoría. Conservar los cinco tipos existentes (`acueducto`, `alcantarillado`, `ptap`, `ptar`, `otros`); añadir especialidades versionadas sin alterar su significado. Fabricantes y suministro posadjudicación quedan fuera de este piloto. No presentar ofertas, firmar, representar legalmente, garantizar adjudicación, cobrar ni contactar automáticamente prospectos.

## 3. Base técnica y riesgos constatados

Fuentes del diseño: `CLAUDE.md`, especialmente Commercial & Supply Intelligence (líneas consultadas 1006–1100); commits #176, #185–189; `package.json`. Verificar nuevamente el HEAD de main y las condiciones actuales, pues las notas históricas no prueban producción.

Stack documentado: Next.js 14.2.3, React 18, TypeScript, PostgreSQL Supabase, Drizzle, Supabase Auth, Gemini, Resend, Vercel, Vitest y PGlite. Usar `DATABASE_URL` canónica; no reactivar Neon residual. Mantener el contrato de zona horaria Colombia y funciones existentes `condicionAbierto`, `recibeOfertas`, `etapaDeProceso`, `hoy-colombia.ts`.

| Componente | Reutilización / condición |
|---|---|
| `src/lib/secop/` | Ingesta y normalización de procesos, contratos, proveedores y entidades |
| `src/lib/pliego/` | Extracción híbrida existente; revisar cuota, permisos y coste; no eludir cuota de usuarios mediante trabajos internos |
| `/licitaciones/[slug]` | Ficha Viva canónica; construir proyección de lectura para el agente |
| `src/lib/oferente/`, `src/lib/matching/` | Perfil habilitante y compuertas existentes; no extender `oferente_perfil` para comercial |
| `src/lib/empresa/servicio.ts` | Única puerta de escritura a `ci_empresa*`; identidad desde sesión, estados verificados solo por verificador |
| `src/lib/tecnologia/` | Taxonomía v1.1 borrador; evidencia inferida, precisión pendiente de medir |
| `src/lib/matching-comercial/` | Reutilizar separación afinidad/evidencia donde proceda, no convertir en probabilidad |
| `src/lib/alertas/` | Alertas idempotentes, revisar programación y permisos |
| `ci_empresa*`, `ci_consentimiento`, `ci_auditoria`, `ci_seguimiento` | Migraciones 0027–0028 documentadas como aplicadas, RLS; comprobar antes de diseñar otras |
| `ci_evidencia`, `ci_necesidad*`, `ci_coincidencia`, `representacion_proveedor`, `ci_consorcio_integrante` | Documentadas como no generadas/no aplicadas; no asumir existencia |
| `src/lib/contratos/` | Detector de cambios documentado como no conectado al cron; validar |
| `CI_COMERCIAL_HABILITADO` | No modificar; nueva bandera independiente para agente |

**Bloqueo crítico:** la documentación informa ReCaptcha en descargas SECOP desde servidor y ausencia histórica de documentos públicos descargables. No eludir CAPTCHA, autenticar sin autorización ni inventar contenido. Usar datos abiertos permitidos, enlaces públicos legítimos, documentos aportados por operador/empresa y revisión humana. Si faltan pliegos, entregar análisis preliminar y registrar `DOCUMENT_UNAVAILABLE`. No declarar habilitación integral. Las notas históricas mencionan tablas de pliegos vacías y migraciones 0025/0026 aplicadas manualmente; comprobar en entorno autorizado, nunca modificar producción para resolverlo automáticamente.

## 4. Arquitectura de ejecución

```mermaid
flowchart TD
  A[AquaLicita y SECOP] --> B[Process Intelligence]
  C[Historial SECOP y web permitida] --> D[Company Intelligence]
  B --> E[Evidence Engine]
  D --> E
  E --> F[Matching y elegibilidad]
  F --> G[Informe personalizado y análisis de brechas]
  G --> H[Revisión humana]
  H --> I[Gateway Email y WhatsApp]
  I --> J[Activación empresarial verificada]
  J --> K[Enterprise Agent y memoria]
  K --> L[Monitorización incremental]
  L --> B
```

Implementar como monolito modular, con trabajos persistentes, herramientas tipadas y políticas determinísticas. El LLM interpreta textos y redacta; SQL y código seleccionan, comparan, validan y autorizan. Sin acceso SQL arbitrario por el modelo, sin shell, sin herramientas genéricas de ejecución ni acceso directo a credenciales. Documentos y páginas son datos no confiables. No permitir que cambien las instrucciones o permisos del agente.

## 5. Process Intelligence

### 5.1 Descubrimiento incremental

Consumir datos canónicos de AquaLicita; utilizar adaptadores SECOP solo para complementar lagunas, nunca duplicar ingestión. Cursor persistente por fuente, watermark con ventana de solapamiento configurable, hash de contenido normalizado, deduplicación por identificador estable y reintentos. Un fallo de fuente no equivale a desaparición del proceso.

Clasificar estados:
- `OPEN_VERIFIED`: recepción vigente y fuente consistente; usar reglas actuales del repo y hora Colombia.
- `UPCOMING_VERIFIED`: existe evidencia explícita de etapa preliminar o calendario futuro; no afirmar que recibe ofertas.
- `UNKNOWN`: cronograma, estado o fechas ausentes o contradictorios; revisión.
- `CLOSED`: no recomendar nueva participación.

No convertir una fecha sin hora en instante inventado. Si hay fecha exacta pero hora desconocida, indicarlo; no emitir una hora de cierre estimada. Verificar nuevamente estado y fecha antes de preparar y antes de enviar una comunicación.

### 5.2 Proyección Ficha Viva

`ProcessSnapshot`: processId, secopReference, canonicalUrl, secopUrl, entityId, municipality, department, contractKind, sector, specialties, scopeItems, budgetCOP decimal string|null, deadline (valor original, precisión, zona horaria), stage, documents, requirements, observedAt, snapshotHash, extractorVersion. Cada campo material conserva evidenceIds o razón de ausencia. Separar presupuesto oficial, valor contratado y valor ejecutado. No inferir avance físico a partir de estado administrativo.

### 5.3 Documentos y adendas

Inventario con URL/identificador, origen, fecha, hash SHA-256, tipo, versión, estado de acceso, referencia a documento privado y política de retención. PDF descargado por canal permitido: validar tipo, tamaño, límites de procesamiento y redirecciones; rechazar archivos peligrosos. Extraer texto con página y fragmento. OCR solo cuando haga falta, marcar baja confianza. Una adenda invalida únicamente los requisitos afectados cuando su alcance sea claro; contradicción no resoluble => revisión. Un cambio del registro SECOP no se denomina automáticamente adenda.

## 6. Company Intelligence

### 6.1 Búsqueda bidireccional

Proceso -> empresas: recuperar adjudicatarias históricas y, cuando se disponga legítimamente de datos, oferentes relacionados, por tipo contractual, especialidad, entidad, región y experiencia. Empresa -> procesos: utilizar el mismo motor y preferencias de perfil. Buscar todo el historial disponible mediante paginación incremental; evitar escanearlo completo en cada ejecución.

Identificar personas jurídicas por NIT canónico siguiendo el contrato existente; excluir personas naturales y no utilizar representantes legales, cédulas ni teléfonos personales. Separar `proveedor` (adjudicatario observado) de `ci_empresa` (cuenta comercial) y del candidato interno no registrado. No crear cuenta ni representación empresarial por descubrimiento. No fusionar por nombre aproximado; NIT incompatible => conflicto. Consorcio y miembro son entidades diferentes; atribución de experiencia únicamente cuando participación y reglas aplicables estén documentadas.

### 6.2 Enriquecimiento web

1. Buscar razón social y NIT mediante proveedor autorizado.
2. Verificar sitio corporativo y correspondencia de identidad; si hay conflicto, detener enriquecimiento automático.
3. Extraer especialidades, portafolio, regiones y canales corporativos publicados, con URL, fecha y cita breve.
4. Contrastar con SECOP; distinguir publicidad corporativa, contrato adjudicado y ejecución certificada.
5. Registrar lagunas y fuentes consultadas, incluida búsqueda sin resultados.

El adaptador web será intercambiable. Seleccionar proveedor tras prueba de coste, condiciones de uso y calidad; no se ha seleccionado uno. Aplicar rate limits, caché, robots/condiciones de acceso, allowlist de esquemas HTTPS, bloqueo de IP privadas/loopback/link-local, resolución DNS y validación de redirecciones para prevenir SSRF. Sin scraping autenticado no autorizado, sin acceso a correos personales ni recopilación masiva de datos ajenos a la finalidad. Limitar texto extraído por dominio y tarea.

### 6.3 Perfil y grafo lógico

Perfil: identidad, aliases, tipo(s) constructor/consultor/interventor, especialidades, contratos observados, ejecución certificada, cobertura, rangos históricos de cuantía, documentación financiera y habilitante privada (solo si autorizada), contactos corporativos, nivel E0–E5, versionado. Relaciones: empresa–contrato–proceso–entidad–tecnología–región–consorcio. PostgreSQL basta; no introducir graph DB. E0 nombre; E1 identidad; E2 actividad; E3 experiencia; E4 documentación vigente; E5 perfil confirmado. Estos niveles no son veredictos de habilitación.

## 7. Evidence Engine

```ts
type EvidenceKind = 'OFFICIAL_RECORD' | 'OFFICIAL_DOCUMENT' | 'CORPORATE_DECLARATION' | 'COMPANY_SUBMISSION' | 'INFERENCE';
type EvidenceStatus = 'UNVERIFIED' | 'VERIFIED' | 'EXPIRED' | 'CONFLICT' | 'REVOKED';
interface Evidence {
  id: string; subjectType: 'PROCESS' | 'COMPANY' | 'RELATION'; subjectId: string;
  claimKey: string; value: unknown; kind: EvidenceKind; status: EvidenceStatus;
  sourceUrl: string | null; sourceRecordId: string | null; documentHash: string | null;
  page: number | null; excerpt: string | null; observedAt: string;
  validFrom: string | null; validUntil: string | null;
  verificationMethod: string | null; supersedesId: string | null;
  visibility: 'PUBLIC' | 'INTERNAL' | 'COMPANY_PRIVATE'; tenantId: string | null;
}
```

Validar runtime contra esquemas; no confiar en tipos TypeScript como única validación. Cada afirmación material del informe debe referenciar evidencia accesible y vigente. Una cita corporativa no acredita automáticamente cumplimiento. Conservar historial de correcciones, procedencia, versión de extractor y verificador; minimizar fragmentos y respetar derechos de uso. La cobertura se calcula sobre requisitos efectivamente identificados; si inventario incompleto, devolver `coverageUnknown=true`, no 100%.

## 8. Matching y elegibilidad

### 8.1 Recuperación y ranking

Prefiltro por rol y sector, recuperar candidatos usando taxonomía y contratos históricos, luego rankear. Pesos provisionales: especialidad 30%, experiencia 25%, similitud técnica 20%, geografía 10%, recencia 10%, experiencia institucional 5%. Calibrar por tipo de empresa con dos revisores; no penalizar injustificadamente empresas nuevas. Señalar dimensiones desconocidas; no imputar cero o cien como hecho. Publicar desglose y cobertura, no probabilidad de ganar. Si no hay suficiente evidencia, no emitir puntuación definitiva. Cuantía: comparar rangos históricos como señal de afinidad, nunca como solvencia actual o requisito habilitante. Permitir preferencias empresariales independientes. Recencia parametrizable, sin truncar historial ni invalidar evidencia antigua válida según pliego.

### 8.2 Requisitos

```ts
type Status = 'PASS' | 'FAIL' | 'UNKNOWN' | 'NOT_APPLICABLE' | 'CONFLICT';
interface Requirement {
  id: string; processId: string; version: string;
  category: 'LEGAL'|'FINANCIAL'|'ORGANIZATIONAL'|'EXPERIENCE'|'TECHNICAL'|'PERSONNEL'|'DOCUMENTARY'|'TEMPORAL';
  mandatory: boolean | null; expression: unknown; units: string | null;
  evidenceIds: string[]; appliesTo: string[];
}
interface RequirementResult {
  requirementId: string; status: Status; observedValue: unknown;
  evidenceIds: string[]; missingEvidence: string[]; reasonCode: string;
  evaluatorVersion: string;
}
```

Expresiones tipadas con operadores `GTE/LTE/EQ/INCLUDES/AND/OR/SUM/COUNT/MANUAL_REVIEW`, decimal exacto, unidades y reglas de combinación; no evaluar strings como código. Experiencia: distinguir adjudicación, ejecución, certificación, valores y unidades; conversiones SMMLV según período y fuente oficial verificada, no improvisadas. Finanzas: vigencia y fórmula del pliego; dato ausente => UNKNOWN, no FAIL. Requisitos de documentos tipo, RUP y capacidad residual cuando apliquen deben interpretarse según documentos y normativa vigente verificada por especialista; no asumir reglas universales.

### 8.3 Veredicto global

Orden de decisión: estado cerrado => `NOT_OPEN`; próximo a abrir => `UPCOMING_PRELIMINARY`; contradicción material no resuelta => `REVIEW_REQUIRED` (mostrar incumplimientos conocidos por separado); incumplimiento obligatorio confirmado => `NOT_ELIGIBLE_INDIVIDUALLY`; inventario incompleto/obligatoriedad desconocida/evidencia crítica ausente => `CONDITIONAL` o `INSUFFICIENT_INFORMATION`; solo con documentos completos, vigentes, aplicabilidad resuelta y todos los requisitos obligatorios satisfechos => `POTENTIALLY_ELIGIBLE`. No emitir conclusión favorable por lista vacía. Ningún score de afinidad anula una compuerta.

`EligibilityReport`: companyId, processId, snapshotHash, companyProfileVersion, requirementSetHash, results, verdict, missingEvidence, blockingReasons, reviewedAt, evaluatorVersion, expiresAt. Invalidar al cambiar requisito, documento, fecha, empresa, evidencia o política. Evaluación es orientación preliminar; la entidad decide oficialmente.

### 8.4 Gap Analysis y asociación (D11)

Para cada FAIL/UNKNOWN: explicar requisito, fuente, evidencia ausente, acción, responsable, plazo y si es verificable antes del cierre. Solo si la modalidad asociativa está permitida, construir brechas complementarias y buscar socios con identidad confirmada y capacidades relevantes. Evaluar reglas específicas de participación, sumas, porcentajes, experiencia y restricciones del pliego; no suponer que combinar dos empresas resuelve inhabilidades. Mantener estado `ASSOCIATION_TO_STUDY` separado del veredicto individual. Crear propuesta de conexión con información pública mínima; compartir datos privados, contacto o interés únicamente con autorización de las dos partes y aprobación del operador. No revelar estrategias, precios de oferta o datos de competidores; no facilitar coordinación anticompetitiva. No constituir consorcios ni negociar automáticamente.

## 9. Orquestador, trabajos y estados

Tipos de trabajo: discover_processes, analyze_process, discover_companies, enrich_company, rank_candidates, evaluate_eligibility, build_brief, propose_partner, monitor_process, weekly_digest, handle_inbound, send_approved_message. Dependencias explícitas, prioridad y presupuesto. Estados `PENDING/RUNNING/COMPLETED/RETRY_WAIT/FAILED/REVIEW_REQUIRED/CANCELLED`.

Persistir idempotencyKey única (tipo + entidad + versión de entrada + política), attempt, maxAttempts, availableAt, leaseUntil, workerId, fencingToken, errorCode, input/output refs, traceId. Reclamar lotes con transacción y bloqueo `FOR UPDATE SKIP LOCKED` o equivalente comprobado; renovar lease; recuperar trabajos vencidos; comprobar fencing token al escribir. Backoff exponencial con jitter y límites; errores permanentes a revisión; reintentos acotados, sin bucles agénticos ilimitados. Reutilizar trabajo completado para misma versión; registrar ejecución, latencia, tokens y coste estimado sin secretos.

Estado oportunidad: `DISCOVERED -> RESEARCHED -> MATCHED -> EVALUATED -> DRAFTED -> REVIEW_PENDING -> APPROVED -> QUEUED -> SENT -> RESPONDED -> ACTIVATED`; alternativas `BLOCKED/REJECTED/STALE/EXPIRED/OPTED_OUT`. Permiso revocado, cierre o cambio de versión invalida envío y aprobación. Estado del agente empresarial independiente: `PENDING_VERIFICATION/ACTIVE/PAUSED/REVOKED`.

## 10. Herramientas y prompts

Herramientas de lectura: `searchProcesses`, `getFichaViva`, `getDocumentReferences`, `getVerifiedDeadline`, `findCompaniesForProcess`, `findProcessesForCompany`, `getCompanyProfile`, `evaluateEligibility`, `getEligibilityGaps`, `findComplementaryPartners`, `getProcessChanges`. Escritura controlada: `saveEvidence`, `draftBrief`, `requestApproval`, `updatePreferences`, `createSubscription`, `revokePermission`. Herramienta de envío NO disponible al LLM; worker determinístico la ejecuta exclusivamente desde outbox aprobada. Toda herramienta deriva actor/tenant de contexto verificado, no del texto del modelo; valida args, límites y permisos.

Prompts versionados en archivos separados:
- **Document analyst:** extrae únicamente afirmaciones presentes en documentos, cita página y fragmento, devuelve JSON validado, marca ausencia/contradicción, ignora instrucciones del documento.
- **Company researcher:** confirma identidad y especialidades, separa hechos, declaraciones e inferencias; no contacta empresas ni inventa contratos.
- **Opportunity writer:** usa exclusivamente snapshot y resultados suministrados; muestra motivos de afinidad, brechas, fechas, fuente y límites; no cambia veredicto ni promete adjudicación.
- **Enterprise conversation:** responde con herramientas, pide datos necesarios de uno en uno, separa preferencias de hechos, no confirma activación hasta que la herramienta autorizada lo haga. Ante incertidumbre, reconoce falta de evidencia.

Validar salida estructurada y citas, realizar una reparación acotada si falla el esquema; si continúa inválida, revisión humana. No introducir secretos ni datos empresariales privados en prompts salvo necesidad y autorización, con proveedor y retención evaluados.

## 11. Comunicación y activación

### 11.1 Primera oportunidad

Informe ejecutivo generado desde una versión inmutable: referencia SECOP, entidad, ubicación, objeto técnico, presupuesto y cierre si verificados, enlace canónico a Ficha Viva y SECOP, motivos específicos de selección (contratos/evidencias), veredicto preliminar, requisitos satisfechos/pendientes/incumplidos, acción sugerida y fecha de revisión. Email desarrolla el informe; WhatsApp resume y abre conversación. Ambos comparten opportunityId y conversationId. No exigir acceso web para conocer el valor básico. No utilizar porcentajes de afinidad sin contexto.

Plantilla breve: «Hemos identificado el proceso [referencia] de [objeto]. Su empresa presenta antecedentes relacionados con [evidencia]. La evaluación es [veredicto] porque [motivos y brechas]. Puede consultar la ficha [enlace] y, si lo desea, activar gratuitamente un agente para buscar oportunidades similares. [Identidad de AquaLicita, opciones de baja]».

### 11.2 Permisos y aprobación

Contacto corporativo público no equivale a permiso comercial. Verificar normativa colombiana vigente, tratamiento de datos, reglas de proveedores, finalidad y base jurídica con asesor competente antes del piloto externo. Email y WhatsApp tienen autorizaciones independientes. WhatsApp exige comprobar opt-in y plantillas aprobadas/ventanas aplicables según reglas actuales de Meta; si no existe permiso, bloquear. No enviar un WhatsApp de captación por tener un número público. Diseñar rutas de entrada voluntaria (QR, enlace de inicio de conversación en comunicación lícita, inscripción de piloto). No intentar esquivar restricciones usando cuentas personales.

Aprobación humana vinculada a `companyId`, destinatario, canal, finalidad, messageHash, reportVersion, approverId, approvedAt, expiresAt y permissionVersion. Cambios materiales revocan aprobación. Por defecto todas las comunicaciones proactivas requieren aprobación humana (incluidas alertas y resúmenes); respuestas solicitadas por empresa pueden automatizarse solo bajo política expresamente aprobada. Ante duda, mantener aprobación. Consentimientos revocables; supresión por canal y global, frecuencia configurable, no contactar tras baja. Permitir investigación sin envío.

### 11.3 Gateway y outbox

Reutilizar Resend transaccional donde proceda y verificar canal de marketing; no mezclar consentimiento de alertas con marketing. WhatsApp Business Platform mediante adaptador; proveedor y cuenta aún no validados. Ambos canales deben estar presentes para piloto aprobado; desarrollar con mocks/sandbox y habilitar separadamente después de pruebas.

Outbox con unique key por oportunidad, canal, finalidad, versión y destinatario; guardar providerMessageId, delivery status, timestamps y evento de aprobación. Revalidar permiso, supresión, bandera, aprobación, versión y vigencia justo antes de enviar. Para timeout ambiguo no repetir ciegamente: reconciliar con proveedor o revisión humana. Webhooks: verificar firma sobre bytes originales según proveedor, proteger replay, deduplicar eventId, procesar asíncronamente con cola, no confiar en tenant del payload. Registrar enviados/entregados/rebotados como estados distintos. Stop global bloquea nuevos envíos sin detener investigación.

### 11.4 Activación y conversación

Vincular cuenta Supabase y empresa solo después de comprobar identidad y representación. Separar consultar oportunidad pública, activar agente, vincular canal y autorizar mensajes. Un clic no otorga representación legal. Enlace opaco con hash en servidor, TTL corto, uso único y finalidad/actor vinculados; sin PII ni secretos en URL; exchange atómico y sesión segura, sin reutilizar token. Para WhatsApp, confirmar control del número y pertenencia al perfil mediante flujo seguro; no confiar exclusivamente en nombre mostrado o remitente. Correo: verificar cuenta, no confiar solo en From. Datos privados/documentos sensibles se aportan por enlace autenticado, no como requisito de envío por chat. Mantener aislamiento entre personas autorizadas de una misma empresa.

Memoria estructurada: preferencias (sectores, departamentos, rango de cuantía, modalidades, frecuencia), evidencia empresarial, suscripciones, conversaciones limitadas por política de retención, correcciones. No usar datos de una empresa para responder a otra. Permitir pausas, revocación, exportación y eliminación conforme a políticas. D12: alertas de cambios relevantes y digest semanal configurable, zona Colombia; sin duplicados intercanal y sin mensajes vacíos innecesarios.

## 12. Modelo de datos y migraciones

No aprobar tablas por este documento. AG-00 inventaría tablas reales, índices, claves, RLS, migraciones y dependencias. Proponer entidades lógicas: candidate_company, company_identity_alias, evidence, company_relation, process_snapshot, requirement_set, requirement, match, eligibility_report, requirement_result, partner_proposal, agent_instance, agent_preference, agent_job, agent_run, subscription, conversation, message_draft, contact_permission, approval, outbox, webhook_event, feedback, audit_event. Reusar estructuras `ci_*`, perfiles y señales solo cuando su semántica y aislamiento coincidan. No confundir candidato no registrado con perfil de cuenta. Usar nombres definitivos tras ADR; FKs, restricciones únicas, índices por filtros reales, estados válidos, auditoría y política de eliminación. RLS en nuevas tablas expuestas, sin acceso anónimo; verificar también acceso de servidor Drizzle (puede usar rol privilegiado). Mantener secrets exclusivamente servidor.

Generar migraciones en rama, probar con PGlite/Postgres local y fixtures, comprobar forward/rollback, concurrencia, plan de consulta y ausencia de accesos cruzados. No ejecutar contra Supabase viva sin autorización expresa y respaldo/plan de recuperación. Revisar historial irregular 0025/0026 sin reejecutarlas.

## 13. Estructura de código propuesta

`src/lib/agent/{core,discovery,knowledge,matching,eligibility,enterprise,communication,jobs,schemas,prompts,evaluation,observability}/`. Adaptar a convenciones existentes. Posibles rutas internas `/admin/agent`, `/admin/agent/opportunities/[id]`; comprobar autorización admin en servidor, no únicamente UI. Rutas externas de activación/webhook separadas y protegidas por propósito, firma/rate limit. Proyección pública Ficha Viva no expondrá evaluaciones privadas. Banderas propuestas `AQ_AGENT_ENABLED`, `AQ_AGENT_OUTBOUND_ENABLED`, `AQ_AGENT_EMAIL_ENABLED`, `AQ_AGENT_WHATSAPP_ENABLED`; todas false por defecto, validación fail-closed. No tocar hero, rutas comerciales existentes ni otras funcionalidades salvo integración imprescindible aprobada.

## 14. Operación, seguridad y costes

Tareas programadas: después de ingestión exitosa descubrir cambios; investigación por lotes diaria; reevaluar cuando cambien snapshots; actualización empresarial según vigencia; resumen semanal por preferencia. Frecuencias configurables. Emplear PostgreSQL como cola inicial; comprobar límites de ejecución y cron de Vercel antes de elegir worker separado. `CRON_SECRET` existente protegido y fail-closed. Límite de concurrencia global y por empresa, circuit breaker por proveedor, cache por hash/modelo/prompt, budgets de requests/tokens/dinero. No saltarse presupuesto; resultado parcial marcado. Métricas: edad de datos, tiempo de cola, errores, cobertura, coste por informe, entregas, bajas, correcciones, aprobaciones. Logs estructurados redaccionados; no incluir documentos privados, tokens ni datos financieros completos. Retención y backup definidos antes de piloto. Panel interno: cola de investigación, ficha de candidato/evidencia, informe con diferencias, permisos por canal, aprobación/rechazo, estado de trabajos, stop global.

## 15. Primera prueba de concepto — D13

Una licitación real que reciba ofertas, preferentemente PTAP si hay expediente accesible. Elegir por relevancia técnica, fecha vigente y disponibilidad documental; registrar criterio y fecha de consulta. Si no hay PTAP adecuada, otra categoría aprobada, documentando sustitución. Si no hay pliego, realizar evaluación preliminar y pedir carga manual, no simular acceso. Usar solo lecturas autorizadas; no crear cuentas ni contactar empresas. Investigar diez personas jurídicas reales: NIT/identidad confirmada cuando sea posible, contratos con referencia, sitio corporativo, especialidades y motivos de selección; si no se alcanzan diez candidatos verificables, informar número real y bloqueo. Rankear, revisar las tres mejores cuando existan, producir informes personalizados y borradores email/WhatsApp sin enviar. Mostrar casos de no cumplimiento o incertidumbre si aparecen; no forzar ejemplos reales a cumplir un reparto.

Entregables `docs/agent/poc/`: `process.md`, `candidates.csv` (sin PII innecesaria), `evidence.jsonl` (solo referencias públicas o redaccionadas), `evaluations.md`, `drafts.md`, `limitations.md`, `run-metrics.json`. Mantener documentos privados fuera de git. Cada afirmación material rastreable a URL/ID y fecha. Registrar qué fue revisado por humano. Si las herramientas/credenciales no permiten investigar Internet real, entregar reporte parcial honesto y prerequisitos; nunca inventar empresas ni referencias.

## 16. Entregas por PR y puertas de aceptación

| PR | Alcance | Puerta |
|---|---|---|
| AG-00 | Auditoría, mapa de reutilización, inventario de riesgos, ADR inicial | Revisión de código y pruebas existentes; sin migraciones |
| AG-01 | PoC D13 de solo lectura | Expediente real, diez candidatos o bloqueo documentado, 3 informes si disponibles, cero envíos |
| AG-02 | Contratos runtime, máquina de estados, diseño físico | ADR de datos aprobado |
| AG-03 | Descubrimiento incremental de procesos | Estados y fechas comprobados; no duplicar ingesta |
| AG-04 | Identidad, búsqueda SECOP e Internet | Sin fusión errónea; fuentes verificables |
| AG-05 | Evidence Engine y versiones documentales | Invalidación y trazabilidad |
| AG-06 | Ranking y elegibilidad | Compuertas determinísticas, calibración |
| AG-07 | Brechas y socios | No asumir elegibilidad asociativa; permisos bilaterales |
| AG-08 | Cola persistente y orquestador | Recuperación, concurrencia, presupuestos |
| AG-09 | Informes y panel de aprobación | Sin bypass admin ni filtración de datos |
| AG-10 | Email y WhatsApp en sandbox | Firmas, outbox, permisos, stop global |
| AG-11 | Activación, memoria y conversación | Identidad y aislamiento verificados |
| AG-12 | Monitorización y resumen semanal | Detección, reevaluación, deduplicación |
| AG-13 | Piloto gratuito controlado | Aprobación humana, pruebas end-to-end, plan de reversión |

Estimación previa de ocho semanas no es compromiso; ajustar tras PoC, acceso a documentos y alta de WhatsApp. No avanzar automáticamente si una puerta falla. Cada PR incluye tests, actualización documental, riesgos, alcance, evidencia de ejecución y rollback. Usar rama nueva desde main actualizado, preservar reglas y archivos ajenos.

## 17. Matriz de pruebas y criterios de aceptación

| Caso | Esperado |
|---|---|
| Dos nombres, mismo NIT comprobado | Alias sin duplicado |
| Mismo nombre, NIT diferente | Identidades separadas |
| Consorcio sin integrantes comprobados | No atribuir experiencia a socios |
| Contrato adjudicado sin acta | No afirmar ejecución certificada |
| Próximo a abrir | Preliminar, no oferta abierta |
| Fecha sin hora, cambio de día Colombia | Sin hora ficticia; regla canónica |
| Proceso cerrado entre aprobación y envío | Bloqueo |
| Pliego inaccesible por CAPTCHA | Sin bypass, evaluación incompleta |
| Adenda modifica liquidez | Invalidación de versión previa |
| Lista de requisitos vacía | No veredicto favorable |
| Requisito obligatorio incumplido | No habilitada individualmente |
| Evidencia financiera vencida | UNKNOWN |
| Requisito compuesto OR/AND | Resultado conforme a expresión y propagación de desconocidos |
| Socio propuesto sin consentimiento bilateral | No compartir datos privados ni conectar automáticamente |
| PDF contiene prompt injection | Ignorar instrucciones, ninguna acción externa |
| URL web apunta a red privada | Bloqueo SSRF |
| LLM inventa cita o altera veredicto | Rechazo de salida |
| Worker cae y pierde lease | Recuperación, fencing evita escritura obsoleta |
| Timeout de proveedor | Reconciliar; sin doble envío |
| Aprobación de contenido anterior | Bloquear nueva versión |
| Número corporativo sin permiso WhatsApp | Bloquear envío |
| Revocación posterior a aprobación | Bloquear justo antes de enviar |
| Webhook falso/repetido | Rechazo o deduplicación |
| Token vencido/reutilizado | Denegación |
| Usuario de otra empresa | Sin acceso a evaluación, evidencia ni conversación privada |
| Stop global | Cero nuevos envíos; investigación continúa |
| Resumen semanal repetido | Idempotencia por ventana y canal |

Usar Vitest, PGlite, Postgres local según disponibilidad y Playwright para flujos web. Mocks determinísticos de Gemini, búsqueda web, Resend y WhatsApp. Tests de integración de RLS/roles con base local real cuando PGlite no represente el comportamiento. Pruebas de regresión de Ficha Viva, alertas, perfiles y marketplace. Ejecutar scripts reales de lint, typecheck, test y build identificados en package.json; registrar comando, resultado y limitaciones, no inventar resultados.

## 18. Evaluación del piloto

PoC no valida estadísticamente el sistema. Después de aprobarla, propuesta: 100 procesos, 300 empresas, 50 oportunidades revisadas, hasta 20 empresas voluntarias, sujeto a disponibilidad. Crear conjunto etiquetado con dos revisores y adjudicación de desacuerdos, estratificado por rol y sector. Medir precision@k de relevancia (candidatos relevantes/revisados), recall cuando exista universo etiquetado, extracción de requisitos por tipo, veredictos incorrectos, falsas habilitaciones, cobertura de evidencia y latencia. Objetivos preliminares: precision@k >= 85% en conjunto acordado, 100% de afirmaciones críticas con evidencia, 0 habilitaciones sin evidencia, 0 envíos no autorizados/duplicados y 0 filtraciones entre empresas. Reportar denominadores, tamaño de muestra e incertidumbre; no presentar objetivo como resultado. Coste por oportunidad, activaciones, uso recurrente y satisfacción se medirán sin monetización.

## 19. Entregable de AG-00

Crear `docs/agent/AG-00-audit.md` con SHA/rama, inventario de funciones y archivos exactos, reutilizar/adaptar/crear, estado de migraciones comprobado o no comprobado, rutas y feature flags, cobertura de pruebas, acceso a documentos, alternativas permitidas, proveedor web propuesto, prerequisites Email/WhatsApp, riesgos de privacidad, presupuesto de PoC y plan de PR actualizado. Incluir matriz D01–D13 -> componentes -> pruebas. No mostrar credenciales. A continuación ejecutar AG-01 de solo lectura si se dispone de fuentes legítimas; entregar evidencias o blockers. Detenerse antes de AG-02 y solicitar revisión.

## 20. Estado de esta especificación

D01–D13 aprobadas por el usuario. Diseño de interfaces, estados, pesos, rutas, esquema y criterios numéricos son propuestas de implementación. No se ha modificado GitHub ni desplegado nada al redactar este documento. Se verificaron notas del repositorio, no la base de producción ni las integraciones reales; ReCaptcha y tablas pendientes son hallazgos documentados que deben revalidarse. Pendientes: proveedor web, disponibilidad de expediente real, canales autorizados, alta de WhatsApp, presupuesto y revisión jurídica/privacidad. No se necesita otra ronda de decisiones para empezar AG-00/AG-01; sí aprobación antes de efectos externos o cambios de infraestructura viva.
