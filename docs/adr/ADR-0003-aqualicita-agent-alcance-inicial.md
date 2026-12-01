# ADR-0003 — AquaLicita Agent: alcance inicial y límites

**Estado:** Propuesto (2026-12-01). Requiere aprobación antes de AG-02.
**Contexto:** `docs/agent/SPEC-v0.4.md` (decisiones D01–D13 aprobadas por el propietario),
`docs/agent/AG-00-audit.md`, `docs/agent/poc/`.

## Decisión

1. El agente es un **módulo del monolito** (`src/lib/agent/`), no un servicio aparte. Lee los datos
   canónicos existentes y no duplica la ingesta; usa SODA de datos.gov.co solo para lo que la ingesta no
   guarda (hora de cierre, fase, inventario de documentos).
2. **Sin descarga automática de documentos de SECOP II** mientras el portal responda 403 al servidor.
   Los pliegos entran por carga manual (`uploadPliego()`) y la evaluación sin pliego se queda en
   `INSUFFICIENT_INFORMATION`.
3. **El candidato descubierto no es una cuenta.** No se crea `usuario`, `ci_empresa` ni consentimiento
   por descubrir una empresa; se necesita una entidad nueva de candidato (AG-02).
4. **Identidad por NIT**, normalizado (sin dígito de verificación) antes de deduplicar. Un directorio
   de terceros nunca confirma identidad.
5. **Consorcios y uniones temporales** se registran como entidades propias y su experiencia no se
   atribuye a ningún integrante sin fuente.
6. **Ningún envío** sin permiso por canal, aprobación humana vinculada al contenido y revisión jurídica
   previa del piloto. Banderas `AQ_AGENT_*` apagadas por defecto y comprobadas con `=== "1"`.
7. **No se toca** `CI_COMERCIAL_HABILITADO`, el hero, las rutas comerciales ni Biosfera.

## Consecuencias

- La primera comunicación real (D04) depende de tener al menos un pliego cargado: sin él, la
  evaluación personalizada solo puede decir qué falta.
- Hace falta un rol de operador en `src/lib/acceso/politica.ts` (hoy no existe ningún rol de
  administración).
- El extractor necesita una cuenta de servicio con presupuesto propio para no consumir la cuota de
  5 pliegos/24 h de los usuarios.

## Alternativas descartadas

- **Servicio y base separados para el agente:** duplicaría datos y aislamiento; el SPEC lo prohíbe.
- **Automatizar la descarga del portal de SECOP:** supondría eludir un control de acceso.
- **Reutilizar `ci_consentimiento` para prospectos:** exige `usuario_id` y solo admite la finalidad
  `alertas_comerciales`.
