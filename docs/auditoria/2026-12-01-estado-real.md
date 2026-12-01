# Estado real de AquaLicita — 2026-12-01

**Alcance:** auditoría de solo lectura. Ningún cambio funcional, de esquema, de banderas ni de
infraestructura. Mediciones tomadas el 2026-12-01 entre las 01:30 y las 02:00 (hora de Colombia).

**Etiquetas de evidencia**

| Etiqueta | Significado |
|---|---|
| `CÓDIGO` | VERIFICADO_EN_CODIGO: leído en el árbol en `4b295c0` |
| `DOC` | DOCUMENTADO: lo dice un documento del repo; no se volvió a comprobar |
| `LOCAL` | PROBADO_LOCAL: ejecutado en este contenedor (pruebas, build, scripts) |
| `PROD` | VERIFICADO_EN_PRODUCCION: observado en `https://aqualicita.com`, Vercel o Supabase en solo lectura |
| `NO_VERIF` | NO_VERIFICADO |

## 1. Repositorio y despliegue

| Hecho | Evidencia |
|---|---|
| `main` = `4b295c0` (#189, 2026-11-12). Esta rama (`ccr-de279695-jrsikq`) parte de ahí sin cambios de código. | `LOCAL` `git log origin/main` |
| **Producción sirve `4b295c0`** (deployment `dpl_4qSi7q8pATXMVZfhrrTqLwjjEfso`, READY, rama `main`). En este momento `main` = producción. | `PROD` Vercel `list_deployments` |
| 96 ramas remotas y **22 PR abiertos**. Varios solapan con este mandato y ya traen trabajo hecho: #153/#154/#156 (consolidación para lanzamiento, 2026-10-24), #180/#181 (observabilidad e ingesta, 2026-11-11), #179 (predicado NIT). Todos `mergeable_state=clean`. | `PROD` API de GitHub |
| La base viva es el proyecto Supabase `hydrostacks` (eu-west-1, ACTIVE_HEALTHY). Otros dos proyectos de la organización están INACTIVE. | `PROD` Supabase `list_projects` |
| Supabase registra solo 2 migraciones en su propio historial (`indices_proceso_id_ficha`, `reparar_sedes_auditoria`); el resto se aplicó con Drizzle y vive en `drizzle.__drizzle_migrations`, que no se consultó. | `PROD` `list_migrations`; `DOC` CLAUDE.md (0025/0026 sin fila propia) |
| No se leyó ni imprimió ninguna variable de entorno. `DATABASE_URL_UNPOOLED` → Neon queda como `DOC`. | `NO_VERIF` |

## 2. Matriz de módulos

Columnas: **Integrado** (está en `main`), **Activo** (alcanzable por un usuario en producción),
**Probado** (qué prueba existe o se hizo hoy).

| Módulo | Integrado | Activo | Probado | Evidencia y notas |
|---|---|---|---|---|
| Hero territorial y mapa | Sí | Sí | `LOCAL` pruebas; `PROD` 200, sin desborde a 412 px y 1440 px | `app/page.js:29` ISR 6 h; respuesta cacheada con `age` ≈ 5,8 h. **Ver H-01**: el destacado «Agua potable» es un contrato de aseo. |
| Buscador / vitrina `/licitaciones` | Sí | Sí | `PROD` búsqueda por número `CO1.REQ.11423768` devuelve la ficha con `noindex` | Filtros GET en `src/lib/secop/filtros-vitrina.ts`. |
| Ficha Viva `/licitaciones/[slug]` | Sí | Sí | `PROD` 200 en móvil y escritorio | **ISR real 72 h** (`app/licitaciones/[slug]/page.tsx:43`, `revalidate = 259200`); CLAUDE.md dice 12 h (líneas 18 y 897). |
| Proyectos adjudicados | Sí | Sí | `PROD` 200, h1 «Los proyectos de agua y saneamiento más grandes del mes» | PR #164 (borrador) sigue abierto con trabajo relacionado. |
| Radar institucional (`/licitaciones/entidades`) | Sí | Sí | `PROD` 200 | `app/api/radar/entidades/route.ts` sin sesión (datos públicos). |
| Diagnóstico | Sí | Sí | `PROD` 200; `LOCAL` pruebas | Reclamo con cuenta real sin verificar (PENDIENTES §13). |
| Auth (correo, Google, recuperación) | Sí | Sí | `LOCAL` pruebas | Recuperación sin validación en vivo (PENDIENTES §59). **Ver H-02** (open redirect). Supabase: protección de contraseñas filtradas **apagada** (`PROD` advisors). |
| Análisis de pliegos | Sí | Sí (con cuenta) | `LOCAL` pruebas | Cuota 5/24 h reservada antes de Gemini (`src/lib/secop/pliego-upload.ts:61`, `src/lib/pliego/cuota.ts:40`). Límite de 20 MB (`next.config.js`). `pliego_proceso` a 0 filas según `DOC` (no recontado). |
| Alertas | Sí | **Condicional** | `LOCAL` pruebas | `vercel.json` programa `/api/cron/alertas`, pero el handler devuelve `{disabled:true}` salvo `ALERT_EMAILS_ENABLED=true` (`app/api/cron/alertas/route.ts:35`). Valor en producción `NO_VERIF`. El runbook dice que `alertas` está fuera de `vercel.json`: desfase documental. |
| Cron `tick` | Sí | Sí | `PROD` 401 sin `Bearer` | Falla cerrado (`app/api/cron/tick/route.ts:61-68`). Solo la ingesta produce 500; #180 propone 500 si falla cualquier etapa. |
| Marketplace `/marketplace` | Sí | Sí, **enlazado desde el menú y el hero** | `PROD` 200; 119 oportunidades; 18 enlaces a fichas sin WebGL | `noindex, follow` (`app/marketplace/page.tsx:17`). Primer acceso en móvil 8,2 s (frío); repeticiones 0,55–1,1 s. **Ver H-01** (tarjetas mal clasificadas) y **H-07** (noindex en la ruta principal). |
| Inteligencia comercial `/comercial` | Sí | **Página informativa pública** | `PROD` 200 | `app/comercial/page.tsx` no está detrás de la bandera; CLAUDE.md dice que «cada ruta `/comercial/*` responde 404». |
| Explorador y ficha comercial | Sí | No | `PROD` 404 | Bandera `CI_COMERCIAL_HABILITADO` apagada (`src/lib/comercial/habilitado.ts`). |
| Perfil empresarial `/comercial/perfil` | Sí | No | `PROD` 404; `LOCAL` pruebas | El comentario de `app/comercial/perfil/page.tsx:10` dice «el middleware la protege»; `middleware.ts` la excluye a propósito. Filtrado por `usuarioId` de sesión (`src/lib/empresa/servicio.ts:92`). |
| Matching comercial | Sí (librería) | **No conectado** | `LOCAL` pruebas unitarias | `src/lib/matching-comercial/` no lo importa ninguna ruta ni componente (`grep`). |
| Taxonomía tecnológica | Sí | Solo tras la bandera | `LOCAL` pruebas | `v1.1.0-borrador`, precisión sin medir (`DOC` PENDIENTES §60). |
| Cambios de contrato | Sí (script) | **No** | `LOCAL` pruebas | `src/lib/contratos/` solo lo usa `scripts/ci-contratos-base.ts`; `tick` no lo llama. |
| Talent Intelligence | Sí (librería y página informativa) | **Solo la página `/talento`** | `PROD` 200; `LOCAL` pruebas | `src/lib/talent-intelligence/` no lo importa ninguna ruta ni componente. Sin tabla en el esquema. La página lo dice con honestidad. |
| Conexión proveedor–contratista | No | No | — | No existe código; D10 y la tabla `representacion_proveedor` sin generar (`DOC` §60). |
| Marketplace transaccional | No | No | — | No hay pagos, pedidos ni mensajería. `/marketplace` es un explorador de procesos. |

## 3. Seguridad

| Hecho | Evidencia |
|---|---|
| Las tres rutas cron exigen `CRON_SECRET` como `Bearer` y fallan cerradas con 401 si falta. Comparación con `!==` (no en tiempo constante). | `CÓDIGO` `app/api/cron/*/route.ts`; `PROD` `/api/cron/tick` → 401 |
| Supabase no reporta ninguna tabla de `public` sin RLS; 40 tablas con RLS y sin políticas (esperado: la app usa conexión directa). | `PROD` advisors `rls_enabled_no_policy` (INFO), sin `rls_disabled` |
| Avisos de Supabase: `pgstattuple` instalada en `public` (WARN); protección de contraseñas filtradas desactivada (WARN). | `PROD` advisors |
| Rutas privadas de API: todas comprueban sesión (`getSessionUser`, `autorizar`, `operacionPersonal`) y filtran por la cuenta de sesión en `WHERE`. Revisadas: `al/filtros` (`store.ts:57,99,107`), `mis-procesos` (`store.ts`, `usuario_id=${…}` en todas), `empresa/servicio.ts`. | `CÓDIGO` |
| `/mis-coincidencias`, `/perfil` y `/mis-filtros` no están en `PROTECTED_PREFIXES` pero comprueban la sesión en la página. | `CÓDIGO` |
| **El saneador de `next` acepta `/\evil.com`.** `safeNext()` (`src/lib/supabase/actions.ts:23-25`) solo rechaza `//`; el analizador WHATWG trata `\` como `/`, y `new URL("/\\evil.com", "https://aqualicita.com")` resuelve a `https://evil.com/`. Se usa en `redirect(next)` tras iniciar sesión (línea 43) y en registro (línea 104). `src/lib/mis-procesos/retorno.ts` ya lo hace bien. | `CÓDIGO` + `LOCAL` (Node `URL`). Explotación extremo a extremo `NO_VERIF` |
| `/dev/sesion` responde 404 en producción y solo existe con `NODE_ENV=development` y `AQ_SESION_LOCAL=1`. | `PROD` 404; `CÓDIGO` `src/lib/sesion-local/sesion-local.ts:43` |
| Cabeceras de `/`: HSTS presente; **faltan** `Content-Security-Policy` o `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` y `Permissions-Policy`; sale `x-powered-by: Next.js`. | `PROD` `curl -I`; `CÓDIGO` `next.config.js` sin `headers()` |

## 4. Datos visibles en producción (01:33, hora de Colombia)

| Lugar | Lo que se ve | Comentario |
|---|---|---|
| Hero, pestaña Agua potable | «Contratar la prestación del servicio de aseo integral; corte de césped; lavado y desinfección de tanques…», Secretaría del Deporte y la Recreación de Cali, $23.505 M, cierre 17 dic 2026 (`CO1.REQ.11423768`) | Regla «mayor presupuesto con ≥ 5 días» (`src/lib/secop/destacados-portada.ts:107`) sin umbral de confianza del tipo. **H-01** |
| Hero, segunda familia | «Tienda nueva», Vallecaucana de Aguas, $11.327 M (`CO1.REQ.11441713`) | Objeto sin contenido técnico; no se clasificó a mano. |
| `/marketplace` | 119 oportunidades abiertas; 80 entidades; 116 de 119 publican presupuesto; $161 mil M | Coherente con `condicionAbierto()`; no contrastado con SECOP (A02 sigue `NO_VERIF`). |
| `/marketplace`, primera página | «Mantenimiento piscina POLICÍA METROPOLITANA DE BARRANQUILLA» y «Servicio de fumigación contra vectores…» como «Agua potable · Acueducto» | **H-01** |

Las cifras de 7.399 / 1.318 / 2.394 y 76 / 15 / 29 del diagnóstico de partida **no** se pudieron
reproducir con lo que pinta la portada hoy (no muestra esos totales en el HTML servido). `NO_VERIF`.

## 5. Diferencias código – documentación

| Documento | Dice | Realidad |
|---|---|---|
| CLAUDE.md (l. 18, 897) | Ficha con ISR de 12 h | 72 h (`page.tsx:43`); #153 ya lo corrige |
| CLAUDE.md, bloque Commercial | «apagada, cada ruta `/comercial/*` responde 404» | `/comercial` es pública desde #177 |
| `app/comercial/perfil/page.tsx:10` | «el middleware la protege» | No está en `PROTECTED_PREFIXES` (a propósito) |
| `docs/runbook-correo-y-alertas.md:38` | «Solo `/api/cron/tick` … `alertas` fuera» | `vercel.json` programa también `alertas` (con interruptor `ALERT_EMAILS_ENABLED`) |
| `docs/CONDUCTA.md` §5 | `npx prettier --check "src/**/*" "app/**/*"` como verificación | Falla siempre: el glob incluye fuentes binarias de `app/fonts/`; #179 corrige solo el conteo de pruebas |
| `docs/CONDUCTA.md` §5 | «110 archivos de prueba» | 230 (`LOCAL` vitest) |

## 6. Hechos, hipótesis y recomendaciones

- **Hechos:** todo lo marcado `CÓDIGO`, `LOCAL` o `PROD` arriba.
- **Hipótesis:** que el open redirect sea explotable con el formulario de `/login` sin JavaScript
  (303 con `Location: /\evil.com`); que los destacados mal elegidos sean frecuentes y no un caso
  aislado (solo se vieron los de hoy); que el arranque en frío de `/marketplace` (8,2 s) se repita.
- **Recomendaciones:** en `2026-12-01-backlog.md` y en el SPEC.
