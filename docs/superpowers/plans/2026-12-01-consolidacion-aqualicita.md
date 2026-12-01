# Plan — Consolidación de AquaLicita (diciembre de 2026)

SPEC: `docs/superpowers/specs/2026-12-01-consolidacion-aqualicita.md`. Cada PR es pequeño, va
contra `main`, necesita los cinco checks en verde (`docs/CONDUCTA.md` §4) y **no se despliega ni se
integra sin aprobación**. `main` despliega a producción en cada merge, así que el merge es el
despliegue y la reversión es `git revert` del merge (o «Instant Rollback» de Vercel al deployment
anterior, `isRollbackCandidate: true`).

## Secuencia

| # | PR | Requisito | Depende de | Archivos | Pruebas | Riesgo | Reversión |
|---|---|---|---|---|---|---|---|
| 0 | Esta auditoría (docs) | — | — | `docs/auditoria/*`, este plan y el SPEC | — | Nulo | Revert |
| 1 | Integrar #179 (NIT) | R4.1 | — | `vitrina.ts`, CONDUCTA | Existentes | Bajo | Revert |
| 2 | Integrar #181 (sink sin reescritura) | R4.1 | — | `dbIngest.ts` + prueba | Existentes + vigilar el `tick` siguiente | Medio: ingesta | Revert; el sink vuelve a reescribir |
| 3 | Integrar #180 (`tick` 500 si falla una etapa) | R4.1, R5 | 2 | `tick`, `tick-status.ts` | Existentes | Bajo | Revert |
| 4 | Destino interno único | R2 | — | `src/lib/…/ruta-interna.ts`, `actions.ts`, `auth/callback`, `dev/sesion` | Tabla de vectores | Bajo; **plan aprobado (auth)** | Revert |
| 5 | Medición de H-01 (solo lectura) | R1.3 | Autorización de lectura | `scripts/sql/medir-destacados-ajenos.sql` | — | Nulo | — |
| 6 | Destacados y marketplace solo de agua | R1 | 5 | `src/lib/classify/…`, `destacados-portada.ts`, `marketplace/consulta.ts` | Regresión con los 3 casos; PGlite | Medio: portada | Revert |
| 7 | Cabeceras básicas + cron en tiempo constante | R3.1–R3.2 | — | `next.config.js`, `app/api/cron/*` | Playwright + `curl -I` en el preview | Bajo | Revert |
| 8 | CSP `Report-Only` | R3.1 | 7 | `next.config.js` | Revisar informes una semana | Bajo | Revert |
| 9 | Documentación al día | R4.2 | 1, 3 | CLAUDE.md, runbook, CONDUCTA, `.prettierignore` | `prettier --check` corregido | Nulo | Revert |
| 10 | #153 / #154 / #156: rebasar o cerrar | R4.1 | 9 | Según cada PR | Las suyas | Bajo–medio | Revert |
| 11 | Entorno local sin root + casos A/B | R6 | — | `scripts/local/*` | `local:recorrido` | Bajo (solo dev) | Revert |
| 12 | Piloto Commercial en local | R7 | 11, etiquetado §60 | Sin código de producción | Recorrido con bandera encendida | Nulo en prod | — |

Acciones fuera del repo, del propietario: activar la protección de contraseñas filtradas
(Supabase), decidir sobre `pgstattuple`, responder H-07 y autorizar la lectura de R5.

## Calendario orientativo (reestimado tras la auditoría)

| Periodo | PR |
|---|---|
| 1–6 dic. | 0, 1, 4, decisiones del usuario |
| 7–13 dic. | 2, 3, 5, 6 |
| 14–20 dic. | 7, 8, 9 |
| 21–27 dic. | 10, 11 |
| 28–31 dic. | 12, regresión completa y recorrido en producción |

Commercial y Talent quedan para enero salvo que el etiquetado de §60 esté hecho antes: su
activación depende de criterios (SPEC §3 R7), no de fechas.

## Verificación por PR

```bash
npm test && npm run lint && npx tsc --noEmit && npm run build && npm run presupuesto
```

Y, en el preview de Vercel, el recorrido de Playwright de `docs/auditoria/2026-12-01-pruebas.md` §3.
Después de cada merge: `curl` a las rutas de §2 de ese documento y comprobar que el deployment de
producción lleva el SHA del merge.
