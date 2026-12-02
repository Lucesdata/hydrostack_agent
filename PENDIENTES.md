# Pendientes — AquaLicita

Registro histórico iniciado con el diagnóstico del 2026-08-02 (`AUDIT_REPORT.md`).
Las secciones conservan la numeración original y pueden incluir hallazgos ya
resueltos; **la fecha y la actualización más reciente de cada sección mandan**
sobre su redacción inicial. Antes de actuar, verificar código, despliegue y base
viva: las cifras y los estados operativos aquí son fotografías de su fecha.

## Índice de trabajo abierto (revisión documental 2026-09-28)

| Área | Secciones | Siguiente comprobación |
| --- | --- | --- |
| Correo y operación | §0, §44, §48 | Ejecutar runbook; confirmar SMTP, Resend, cron y entregas reales |
| Fiabilidad del pliego | §2, §5, §6 | Fixture real, citas verificadas y alcance del gate matemático |
| Seguridad y cuenta | §13, §15, §18, §39 | Prueba con cuenta real, grants, páginas legales y destino del PR #39 |
| Datos y procedencia | §28–31, §38, §41 | Calidad de clasificación, espacio en Postgres, FK y paridad de drivers |
| Interfaz y eficiencia | §24–26, §46, §47, §50 | Contraste, estilos heredados, funcionalidades planificadas y consultas sin consumidores |
| Decisiones de producto | §11, §12, §14, §29–30 | Confirmar alcance y límites antes de implementar |
| Commercial & Supply Intelligence | §60 | D10 con Talent Intelligence, etiquetado, Resend, revisión legal y encender la bandera |

§19 documenta decisiones ya resueltas sobre acceso y cuota del pliego; la
ausencia de uso real sigue siendo contexto para priorizar su prueba. §32 es
historial del bloqueo del mapa y del hero, ya construidos. §49 registra la
limpieza hecha y la decisión abierta sobre la tabla `lista_espera_mercado`.
Esta tabla no se elimina de una migración sin revisar filas y uso futuro.

**Histórico del 2026-08-02:** se corrigieron las anclas del navbar y se
eliminó la lógica de IntersectionObserver de aquella versión; las rutas
citadas en auditorías antiguas no describen necesariamente la navegación actual.

---

## Crítico

### 0. Correo sin configurar: registro roto y alertas caídas en prod (2026-09-07)
El registro por correo lleva fallando desde el 2026-08-18 porque el servicio de
correo integrado de Supabase solo entrega a miembros del equipo del proyecto. La
misma pieza faltante tumba las alertas diarias en producción (`AUTH_RESEND_KEY`
no existe en Vercel). El código ya está resuelto; lo que falta es configuración
en Supabase, Resend y Vercel — pasos exactos en
[PENDIENTES-CORREO.md](PENDIENTES-CORREO.md).
**Actualizado 2026-09-19:** el orden verificado de ejecución está en
[docs/runbook-correo-y-alertas.md](docs/runbook-correo-y-alertas.md). Los crons
se vaciaron a propósito el 2026-09-12 por el corte de `raw_record`; ese corte
quedó **abandonado** (decisión del 2026-09-19). `tick` vuelve a `vercel.json`;
`alertas` sigue fuera hasta que el paso 9 del runbook salga bien.

### 1. Extractor de pliegos: restaurar contrato validado (bloqueador de Fase 0) — ✅ resuelto 2026-08-02
El schema actual (`src/lib/pliego/schema.ts`) perdió `lagunas_pendientes` y el campo `codigo` de ítem. Sin ellos no se pueden representar las 6 inconsistencias que certificaron el gate "SALE LIMPIO" del caso UAESP (`docs/secop/uaesp-4182-2026/gate-verdict.md`). La Prueba Binaria de Fase 0 no es reproducible hoy.

Acción: reconciliar `schema.ts`/`prompt.ts` con `docs/secop/uaesp-4182-2026/extraction.json` — agregar `codigo` en `PliegoItem` y un campo `lagunas_pendientes` (o equivalente).

**Nota:** solo se restauró la forma mínima del contrato (`codigo` + `lagunas_pendientes`) exigida para representar las 6 inconsistencias del gate. La estructura completa de `extraction.json` (`partidas > subpartidas > items`, `formato_exigido`, `evaluacion_economica`, `criterios_calificacion`, `garantias`, `acuerdos_comerciales_aplicables`) sigue sin migrarse — el ítem 2 (fixture + test end-to-end) es el que verificaría si hace falta ese nivel de detalle.

### 2. Versionar fixture UAESP + test de regresión end-to-end
Los archivos fuente (PDF del pliego + Excel) solo existían en `~/Downloads` — hoy es imposible re-ejecutar la sonda. `src/__tests__/pliego/` solo usa datos sintéticos del schema nuevo.

Acción: versionar el fixture en el repo (o storage accesible al CI) y agregar test de integración que corra `extractPliego()` contra él comparando con `extraction.json`.

---

## Alto

### 3. `ProcesosTicker`: fallback deshonesto — ✅ resuelto 2026-08-02
`ProcesosTicker.jsx:216` inicializa con `MOCK_ITEMS` (entidades reales con montos ficticios) y si `/api/procesos/recientes` falla, el `.catch` no hace nada — el mock queda visible indefinidamente sin aviso.

Acción: replicar el patrón de degradación honesta que ya usa `app/api/landing-stats/route.ts` (null/"—").

**Nota:** se eliminó `MOCK_ITEMS` y el archivo `mockProcesos.js` (sin otros consumidores). El componente ahora tiene tres estados explícitos — `loading` / `live` / `empty` — y degrada a "— sin datos disponibles en este momento —" si la API falla o no trae ítems.

### 4. Destino de `app/experiencia/` — ✅ resuelto 2026-08-08
Página con `ScrollFilm.jsx` y videos en `/public/experiencia/` de un rediseño anterior — nadie la enlazaba.

**Nota:** eliminada como parte de la consolidación de AquaLicita como producto SECOP único (ver [ADR-0002](docs/adr/ADR-0002-deprecacion-dominio-septico.md)). Recuperable desde el tag `archive/septic-product-2026-08-08` si se retoma.

### 5. Grounding del extractor no verificado
La `cita_textual` la autoreporta el modelo; no hay capa de texto extraído del PDF contra la cual verificar que la cita exista literalmente. Considerar verificador determinístico (page/offset).

---

## Medio

### 6. Suma total vs presupuesto oficial es solo nota, no gate
`validate.ts:78-91` valida aritmética por ítem, pero el chequeo de suma total contra presupuesto oficial solo genera `nota`, nunca `ok=false`. Decidir si debe bloquear.

### 7. `globals.css`: dos bloques `:root` inconexos — ✅ resuelto 2026-08-02
Tema oscuro "cyberpunk" (calculadoras) y tema claro (landing) conviven con convenciones distintas (`--mono` vs `--font-mono`). Unificar o documentar la separación.

**Nota:** se fusionaron los dos `:root` en uno solo con comentarios explicando el origen de cada convención de nombres (no se renombró ni eliminó ninguna variable, incl. `--sans`/`--orb` sin consumidores — cero cambio visual, verificado en landing y calculadoras).

### 8. Tipografía: 4 familias vía `<link>` en vez de `next/font` — ✅ resuelto 2026-08-08
`layout.js:21` carga Orbitron, IBM Plex Mono, Inter y JetBrains Mono por Google Fonts `<link>` (warning de lint). Migrar a `next/font` y documentar la combinación real.

**Nota:** el alcance real era mayor al de un solo archivo — verificado en navegador que `next/font` genera nombres de familia internos ofuscados (no el literal `"Orbitron"`), así que los ~30 archivos que hardcodeaban `fontFamily: "'Orbitron', sans-serif"` etc. se migraron también a `var(--font-orbitron)`/`var(--font-ibm-plex-mono)`/`var(--font-jetbrains-mono)`/`var(--font-inter)` (definidas por `next/font` en `layout.js` y re-expuestas como `--mono`/`--sans`/`--orb`/`--font-mono`/`--font-sans` en `globals.css`). Cero cambio visual — verificado con medición de ancho de texto renderizado y screenshots en landing, calculadoras y Hydro_Agent.

---

## Bajo / Documentación

### 9. Sincronizar docs con la realidad — ✅ resuelto parcialmente 2026-08-08
- `CLAUDE.md`: dice "Next.js 15" (real: 14.2.3); colores documentados `#F7F5EF`/`#1D6FA5` no existen en el repo (reales: `--bg:#FAFAF7`, `--accent:#0369A1`). Además `page.js:248` usa `#FCFCF9` inline sin token.
- `README.md`: describe `app/layout.tsx`/`page.tsx` y `src/components/Calculators/` — reales son `.js` y `src/components/calculator/`.
- `docs/fase-0/0.1-modelo-datos.md:204`: aún lista el índice GIN eliminado en `drizzle/0003`.
- `docs/agent/STEP-1-tool-use.md`: describe loop con Anthropic SDK, pero el agente conversacional real usa Groq — marcar como legado.
- Ningún doc registra que el schema total ya tiene 18 tablas (11 canónicas + 7 de cuentas Fase 1).

**Nota:** resueltos los 4 puntos explícitos del pendiente (versión de Next, tokens de color en `CLAUDE.md`; extensiones/rutas reales en `README.md`; nota del índice GIN retirado en `docs/fase-0/0.1-modelo-datos.md`; aviso de legado en `docs/agent/STEP-1-tool-use.md`). El punto de las "18 tablas" no estaba en el alcance que se me dio para este ítem — queda para una futura pasada de documentación. `page.js:248` con `#FCFCF9` inline tampoco se tocó (es apariencia visual existente, no un dato de doc desactualizado).

### 10. 12 errores de lint conocidos desde 2026-07-18 — ✅ resuelto 2026-08-08
`react/no-unescaped-entities` en varios `.jsx`/`.tsx` y regla ESLint inexistente en `src/lib/db/client.ts:34,36`. Ver `AUDITORIA_TECH_DEBT.md`.

**Nota:** `npx next lint` corrió limpio de errores tras el fix (quedan solo 4 warnings preexistentes — react-hooks/exhaustive-deps ×2, no-img-element, aria-pressed — no forman parte de este pendiente). Comillas escapadas con `&quot;`/`&apos;` en `ProfileDetector.jsx`, `IsometricDiagram.jsx` (×2), `CalculatorSchematics.jsx`, `ComoParticipar.tsx` (×2 líneas); en `src/lib/db/client.ts:34,36` se quitaron los comentarios `eslint-disable-next-line @typescript-eslint/no-require-imports` (la regla no existe en esta config, que solo extiende `next/core-web-vitals` sin el plugin de typescript-eslint).

---

## Módulo de diagnóstico (abiertos el 2026-08-28)

Del cierre de las cuatro fases del módulo. Detalle en `docs/diagnostico/`.

### 12. Variante del cuestionario para régimen especial (Ley 142) — ⚠️ parcial 2026-08-28
Estaba anotado como "fuera de alcance" en la spec, pero clasificar el catálogo
lo ascendió a prioridad: **el 55 % de los procesos de `proceso` son
"Contratación régimen especial"** — el régimen de derecho privado de la Ley 142
con manual de contratación propio. Hoy el diagnóstico le calcula un escalón al
usuario y luego calla ante más de la mitad del catálogo, porque esas
modalidades no son peldaños de la escalera y `normalizarModalidad` devuelve
`null` a propósito (encajarlas sería inventarse un veredicto).

En total, el 79 % de los procesos no corresponde a ningún peldaño: régimen
especial (55 %), contratación directa (15 %), solicitud de información,
concurso de méritos.

**Hecho:** la segunda mitad de esa acción — el texto que explica el silencio.
Las coincidencias de una E.S.P. bajo régimen especial llevan una insignia
"Ley 142 · régimen privado" y una nota que dice por qué el escalón no aplica
ahí (`src/lib/diagnostico/regimen-especial.ts`).

**Sigue abierto:** el cuestionario `co-esp-v1`. Y al ir a los datos apareció
por qué no es un simple "escribir diez preguntas": la Ley 142 **no tiene
escalera de contratación**. Cada E.S.P. fija sus modalidades y topes en su
propio manual, aprobado por su junta, así que "a qué escalón puedes aspirar" no
tiene respuesta universal. Ver `docs/diagnostico/03-variante-ley-142.md` §2 y
§3, con los tres caminos y su coste.

**Ya implementado (2026-08-29):** `co-esp-v1` en versión recortada, 6 de 8
preguntas, en `/diagnostico?v=co-esp-v1`. Faltan las dos que dependen de
revisión jurídica, y por eso el resultado lleva una advertencia de alcance: sin
ellas el cuestionario no tiene bloqueantes absolutos y no puede decirle a nadie
"esto te deja fuera".

**Bloqueado por criterio jurídico:** el alcance de inhabilidades y de los
aportes a seguridad social cuando el contrato se rige por derecho privado
(04-propuesta §7.1). Sin eso no entran las dos preguntas que faltan.

**Dos huecos que NO están bloqueados** (05-hallazgos §5.2), encontrados leyendo
lo que publican las empresas: los **códigos UNSPSC** —el registro del EAAB está
organizado por ellos, y los descarté por creerlos cosa del RUP— y las **listas
restrictivas** OFAC/ONU/BM/BID, por las que EPM suspende el registro. Ninguno
es interpretación de la ley: son requisitos publicados. Ambos están propuestos
en 05-hallazgos §7, pendientes de visto bueno.

**ACUAVALLE revisada (2026-08-29):** el 403 era del WAF; con navegador real
todo es público. Y **corrigió un error de contenido ya publicado**: `co-esp-v1`
afirmaba que estas empresas no exigen RUP, y ACUAVALLE **sí lo exige** entre sus
requisitos de capacidad. Generalicé desde EAAB y EPM a todas. Corregido.

También movió §7.1: su instructivo exige no estar incurso en inhabilidades
*"de conformidad con… Ley 80 de 1993, Ley 142 de 1994, Ley 689 de 2001, Ley 1150
de 2007, Ley 1474 de 2011…"*. No cierra la pregunta del alcance general, pero
ya hay una E.S.P. que lo aplica y enumera las normas.

**Hueco nuevo, propuesto:** declaración de conflicto de interés por parentesco
con el representante legal de la entidad. Entraría en `co-esp-v2`.

**Además, si entra:** `diagnostico.escalon` es `NOT NULL` y un cuestionario sin
escalón pediría migración `0016`.

### 13. Verificar a mano el reclamo del diagnóstico con una cuenta real
El único tramo del flujo sin probar de punta a punta: responder sin sesión,
registrarse y confirmar que el diagnóstico aparece en la cuenta. Cubierto por
tests (`src/__tests__/diagnostico/reclamar.test.ts`,
`src/__tests__/api/auth-callback-route.test.ts`) pero no ejecutado con
credenciales.

Los **tres** caminos hay que probarlos por separado, porque el enganche está en
tres sitios: Google y verificación de correo (`app/auth/callback/route.ts`),
alta con contraseña y login (`signUpAction` / `signInWithPasswordAction` en
`src/lib/supabase/actions.ts`).

### 14. HABILITACIÓN sigue sin fuente numérica — límite conocido, no bug
El diagnóstico **no** puede alimentar `habilitacionGate`: es cualitativo y no
produce `ExperienciaContrato[]` en SMMLV ni los seis indicadores de
`CapacidadFinancieraRUP`. Sin pliego extraído, la compuerta sigue en gris
"requiere pliego", que es lo correcto — la invariante D18 de `verdict.ts`
prohíbe que una compuerta documental pinte verde o rojo sin el pliego.

La única fuente numérica sigue siendo `RupWizard`. El diagnóstico manda ahí a
quien ya está en escalón de menor cuantía o superior.

### 15. Revocar los GRANT de `anon` y `authenticated` (defensa en profundidad)
Ya estaba anotado en `CLAUDE.md` §4 como "refuerzo pendiente, menor" y no
figuraba aquí. Los dos roles conservan `SELECT, INSERT, UPDATE, DELETE,
TRUNCATE` sobre las 23 tablas; RLS los contiene, pero `TRUNCATE` **no** está
sujeto a RLS en Postgres. No es explotable hoy (PostgREST no expone `TRUNCATE`
y nadie tiene credenciales de Postgres para esos roles). Ojo con Storage, que
tiene políticas propias en `storage.objects`.

### 16. `/mis-coincidencias` NO tiene un problema de rendimiento — medido y descartado 2026-08-29

Se abrió porque una petición tardó 8,6 s, y luego otra 11,8 s. **Medido a
fondo, la alarma era mía y era falsa.**

**Primera tanda, cinco peticiones seguidas por ruta:**

| Ruta | 1.ª | 2.ª a 5.ª |
|---|---|---|
| `/mis-coincidencias` | 11,8 s | 0,26 – 0,43 s |
| `/licitaciones` | 2,4 s | 0,64 – 0,72 s |
| `/diagnostico` | 1,0 s | 0,23 – 0,27 s |

De ahí concluí que su arranque en frío era 5× el de `/licitaciones`. **Esa
comparación no valía**: `/mis-coincidencias` fue la primera ruta que pedí, así
que pagó el arranque del despliegue entero y las otras dos ya lo encontraron
caliente. Un test cuyo resultado depende del orden.

**Segunda tanda, rutas nunca tocadas en la primera, con el despliegue ya
caliente:** `/nosotros` 1,7 s · `/soluciones` 0,24 s · `/licitaciones/descubrir`
0,27 s. Si el arranque fuera por ruta, `/nosotros` habría tardado sus ~10 s
también. No los tardó.

**Conclusión: los 11,8 s eran el arranque del despliegue tras inactividad, no
algo de esta ruta.** En caliente responde en 0,26-0,43 s, que es *más rápido*
que `/licitaciones`. No hay nada que arreglar.

#### Lo que sí quedó medido, y sigue siendo cierto

- Sin sesión, el teaser sale de `getEnJuegoMes()`, que **no consulta nuestra
  base**: llama a Socrata, la API pública de SECOP. **3.104 ms** la primera
  llamada, 1.891 y 1.590 después; de eso, 624 ms son resolver el dataset. La
  caché de `fetch` de Next lo absorbe, así que solo lo paga el primer visitante
  tras cada revalidación.
- Aligerar el grafo de imports de la rama anónima —lo que se iba a hacer—
  ahorraría **~360 ms**: 222 de `perfil-store` (casi todo el cliente de base,
  que la rama anónima no necesita), 87 de `alertas`, y migajas del resto.
  **Se descartó**: 360 ms no justifican reestructurar una página que funciona y
  cuyas dos ramas con sesión no se pueden verificar sin credenciales.

#### Si algún día se quiere tocar

Servir el teaser desde nuestro Postgres quitaría la dependencia de Socrata.
Aviso: **los números no son intercambiables tal cual** — Socrata devolvió 1.551
procesos y la consulta local 1.188, porque los filtros difieren. Habría que
replicar el filtro sectorial y el de apertura primero, y `landingStats` también
alimenta la landing.

### 17. Vista de historial de diagnósticos — ✅ resuelto 2026-08-29

La tabla `diagnostico` es append-only y guardaba varios por usuario, pero no
había dónde verlos. `/diagnostico/historial`, con sesión, los lista del más
reciente al más antiguo con su variación de puntaje y cuántos bloqueantes se
resolvieron desde el anterior.

**La variación solo se calcula contra el anterior de la MISMA versión.** Restar
el puntaje de dos cuestionarios distintos daría un número con aspecto de
progreso y sin significado: son escalas distintas sobre preguntas distintas.
Cubierto por test, y visible en pantalla — un historial mixto salta por encima
de la otra variante para encontrar su propio anterior.

De ahí salió `Cuestionario.etiqueta`: donde conviven variantes hay que poder
distinguirlas, y "8 preguntas · 3 minutos" no dice cuál es cuál.

---

## Decisión pendiente del usuario (no es bug)

### 11. Alcance de la regla "no perfilar usuarios"
¿Aplica a la infraestructura de cuentas/alertas de Fase 1 (`cuentas.ts`: perfil de oferente, email, hora de envío — con opt-in explícito, login y unsubscribe), o solo a tracking encubierto de visitantes anónimos? No tocar `cuentas.ts` ni `app/api/alertas/*` hasta aclarar.

---

## Deudas que dejó la alineación del home (2026-09-08)

Del plan `docs/superpowers/plans/2026-09-08-home-alineado-producto.md`.

### 18. Páginas legales `/terms` y `/privacy`
El pie del home las enlazaba sin que existieran como rutas — dos enlaces rotos
en producción, desde siempre. Se quitaron los enlaces al alinear el home. Falta
escribir las páginas y volver a enlazarlas desde `S6Footer.jsx`, añadiéndolas
antes a `src/components/landing/seccionesHome.js`: el pie resuelve cada `href`
por id contra ese catálogo y **lanza en build** si falta, que es justo lo que
impide que el enlace roto vuelva.

### 19. Pliegos y asistentes: historial; acceso y cuota resueltos 2026-09-27
`pliego_proceso`, `conversacion`, `mensaje` y `documento` están a 0 filas: el
extractor de pliegos y los dos asistentes nunca se han usado en producción. El
home ya no los vende como pilares — bajaron a la rejilla de intención marcados
«plan pro» — pero esa frontera todavía no la aplica ningún handler (ver
CLAUDE.md §4: `pliego_extraer` y `asistentes` están declaradas `pro` en
`politica.ts` y siguen protegidas solo por `PROTECTED_PREFIXES`).

Decidir el acceso a `GEMINI_API_KEY` por usuario antes de mandar tráfico ahí.

**2026-09-27:** los asistentes se retiraron (plan «la ficha como centro», PR 1);
sus tablas siguen en el esquema. El pliego se mudó a la §4 de la ficha (PR 2):
cualquier cuenta gratuita puede subirlo, igual que antes en /pliego. La decisión
de `GEMINI_API_KEY` por usuario sigue abierta, y ahora pesa más: la puerta está
en cada ficha pública, no en una página aparte.

**Resuelto el acceso (2026-09-27):** el análisis de pliego es **gratis** por
decisión del usuario; `pliego_extraer` pasó a `gratis` en `politica.ts` y las
acciones de subida consultan `puede()`.

**Resuelta la cuota (2026-09-27):** 5 pliegos por cuenta en 24 h móviles,
contando cada intento que llega a Gemini (`src/lib/pliego/cuota.ts`). Si algún
día se quiere una tabla propia para el uso en vez de `senal_usuario`, exige una
migración aplicada a mano antes de desplegar.

Y una lección de la revisión, que vale más que las dos anteriores: **el copy del
home hacía afirmaciones que el código no sostiene**, y las cazó la revisión, no
el plan. Dos ejemplos reales, ambos corregidos: se prometía que el asistente de
ejecución avisa «antes del vencimiento» de cada plazo (no existe cron ni
notificador; es un chat reactivo), y el hero mostraba `127` procesos nuevos y
`$4.2B` en juego, inventados, cuando `/api/landing-stats` ya devolvía los reales
— que resultaron ser 242 y $309.727 M. Antes de escribir una afirmación nueva en
el home, ábrase el módulo que la sostiene.

### 20. `LandingCards` se importa en el home y no se renderiza en ningún lado — ✅ resuelto 2026-09-27
*El archivo se borró en el PR #82 (limpieza de huérfanos); ya no hay import ni componente.*

`app/page.js` importa `LandingCards` desde
`src/components/landing/LandingCards.jsx` pero nunca la monta — el import
sobrevivió a la reescritura del home mientras el JSX que la usaba desapareció.
Verificado: `grep -rn "LandingCards" app src` solo encuentra el import, nada
que la renderice.

Eso significa que su `useLandingStats()` nunca corre, y las tres tarjetas que
sirve — procesos nuevos, valor en juego, proceso destacado, las mismas cifras
de `/api/landing-stats` que sí se muestran en la fila del hero — no aparecen en
ningún sitio del producto. No es solo un import muerto: es contenido real,
construido y con endpoint funcionando, que un usuario nunca ve.

Decidir entre dos caminos, no dejarlo a medias otra vez: (a) volver a montar
`LandingCards` en el home, en el lugar que le corresponda dentro del nuevo
orden de secciones, o (b) si las tarjetas ya no encajan en el diseño actual,
borrar el componente y recortar `/api/landing-stats` a lo que el hero sí
consume (`nuevos7d`, `enJuego.totalCop`, `sector`), en vez de mantener un
endpoint que sirve más de lo que nadie lee.

**Resuelto el 2026-09-27: (b).** `LandingCards.jsx` se borró junto con su único
test (`monto-destacado.test.ts`, que medía `formatCopMilM`, usada solo ahí), y
`/api/landing-stats` se recortó a `{ sector: { procesosVigilados } }`, lo único
que la portada lee. Dejó de hacer tres consultas en vivo a Socrata y tres a la
base por visita. Con él salieron `getNuevos7d`, `getDestacado` y
`getUltimaConsultaSecop` (que servía a la banda "El mercado ahora", retirada el
2026-09-26); `getEnJuegoMes` se queda porque la lee /mis-coincidencias.

### 21. El aviso por correo, bajado a mención en el home — decidido 2026-09-10
El home alineado (2026-09-08) promovía la alerta diaria a uno de los cuatro
pasos del motor (`S3Motor.jsx`, paso 04) y la repetía en el cierre. El código de
alertas está terminado y probado — pero **en producción no entrega**, por la
misma pieza que bloquea el §0 de este documento: `AUTH_RESEND_KEY` no existe en
Vercel. Verificado el 2026-09-10 con `vercel env ls production`: sólo está
`RESEND_WEBHOOK_SECRET`.

No es un bug del home ni del motor: era una dependencia de orden. Se resolvió
por la segunda salida de las dos que planteaba esta nota — bajar el paso de
pilar a mención — para poder desplegar el home sin prometer una entrega que hoy
no ocurre:

- El motor pasa de cuatro pasos a tres. El cuarto sale de `PASOS`.
- En su lugar queda una frase que dice que el aviso está construido y se
  activará cuando el envío esté configurado, y que hasta entonces las
  coincidencias se consultan en el panel.
- El cierre (`S5DarkClosing.jsx`) deja de decir "y aviso diario".

**Al resolver el §0, revertir esto**: devolver el paso 04 a `PASOS` con su
`ruta("alertas")` y su CTA, quitar la frase de mención y su comentario, y
restaurar "aviso diario" en el cierre. La entrada del catálogo (`alertas` en
`seccionesHome.js`) y el enlace del pie se dejaron intactos justamente para que
la vuelta sea de un solo commit.

---

## Legibilidad del color (auditado el 2026-09-15)

Contexto: al decidir si se adoptaba la paleta crema del spec de rediseño se midió
el color de todo el producto. La decisión fue **conservar los valores actuales**
(`--bg:#FAFAF7`, `--accent:#0369A1`) y gastar el esfuerzo en lo que sí impedía
que la información llegara — ver `CLAUDE.md` §3. Lo que ya se hizo:

- Los tres semánticos bajaron al escalón -700 (`#15803D`, `#B45309`, `#B91C1C`).
  Los tres anteriores eran del escalón -600 y ninguno llegaba a AA como texto de
  11,5px, que es el tamaño al que se pintan las compuertas.
- Los 30 literales de esos colores repartidos por siete archivos se sustituyeron
  por sus tokens, así que ahora hay una sola fuente.
- Se añadieron los alias semánticos del spec (`--text-primary`, `--text-muted`,
  `--surface-elevated`, `--accent-deep`, `--border`) y se definió `--card`, que
  24 sitios usaban como `var(--card, #fff)` sin que existiera.
- `src/__tests__/design/contraste.test.ts` lee los tokens reales de
  `globals.css` y falla si el contraste baja. Antes no había ninguna prueba de
  color en las 23 carpetas del suite.

Lo que quedó abierto, en orden de impacto:

### 22. El segmento UNKNOWN de la barra de elegibilidad es invisible — ✅ resuelto 2026-09-28
*UNKNOWN ya no se rellena con `--line`: va con contorno discontinuo y glifo `?` en `--ink-600`, que contra la tarjeta pasa de 3:1. La excepción conocida de `contraste.test.ts` se retiró. Solo quedaba esta barra en el panel de `/licitaciones/explorar` (`ProcessDetail`); la ficha y la vitrina ya usan `semaforo/Semaforo.tsx`, que lo resolvió antes.*

`.clr-elig-seg--unknown` se pinta con `var(--line)` (`#E5E5E0`), que contra la
tarjeta blanca da **1,26:1** cuando un elemento no textual exige 3,0. En la barra
de cinco segmentos, UNKNOWN no se lee como un estado: se lee como pista vacía. Y
según los comentarios de `verdict.ts`, `habilitacion` es UNKNOWN casi siempre en
Nivel 0 — o sea que el estado más frecuente de la compuerta más importante se
dibuja como nada. Verificado a ojo en el navegador, no solo calculado.

No se arregla oscureciendo el token: se midió toda la familia de grises claros y
ninguno llega a 3,0 (`#A9AFA8` se queda en 2,24). Necesita contorno, trama o un
gris medio — es un rediseño del componente. **Va con la vitrina (Tarea 3 del
spec de rediseño), que es donde el semáforo se rehace de todos modos.**

### 23. La barra de cinco segmentos es solo color, sin texto — ✅ resuelto 2026-09-28
*Cada tramo lleva su glifo (`✓ ! ✕ ?`), blanco sobre el color de estado (4,5:1 o más, medido en `contraste.test.ts`). La barra va con `aria-hidden`: la lista de compuertas de debajo dice lo mismo con palabras. Probado en `ProcessDetail.test.tsx`.*

La lista de compuertas sí lleva glifo (`✓ ! ✕ ?`) junto al nombre, así que ahí el
color nunca viaja solo. La barra no. Y las luminancias del verde y el ámbar
difieren un 4%, así que para alguien con deuteranopia o protanopia PASS y WARN
son el mismo segmento. Incumple la regla 4 del spec de rediseño ("nunca un color
sin texto que lo explique"). Mismo destino que el §22.

### 24. `body` se pinta casi negro con el tema muerto
`app/globals.css` §body declara `background: var(--deep1)` (`#020C10`), `color:
var(--white)` y `font-family: var(--mono)` — los tres del tema oscuro
"cyberpunk" que se retiró con el dominio séptico. Cada página clara lo tapa con
su propio contenedor, así que hoy no se ve; verificado en `/`, `/cuenta` y
`/licitaciones/explorar`. Pero es una pantalla negra esperando a la primera
página que no cubra el viewport entero.

Arreglo probable: `background: var(--bg); color: var(--ink-900); font-family:
var(--font-sans)`. No se hizo aquí porque cambia el punto de partida visual de
todo el producto y merece su propia pasada de verificación, no ir de polizón en
un cambio de tokens.

### 25. `--ink-300` sobre `--surface-alt` está en 4,37:1
Por debajo de AA, y lo estaba antes de esta auditoría. Fijado como excepción
conocida en `contraste.test.ts` con su valor de hoy: no se puede empeorar sin
que el test lo diga. Se arregla oscureciendo `--ink-300` un paso (`#69726D` da
4,56 incluso sobre el crema del spec) cuando alguien toque esa superficie.

### 26. Restos del sistema de color, sin impacto visible
- ~~**`LandingCards.jsx` es código muerto**~~ — borrado el 2026-09-27, junto con
  las reglas `clr-verdict-*` de `globals.css` y el resto del CSS del tema séptico
  que ya no pintaba nada (calculadoras `hs-*`, Hydro_Agent, rejilla, scanline).
- **`#DADAD2` aparece 20 veces sin ser token**, conviviendo con `--line`
  (`#E5E5E0`): hay dos grises de borde y ninguno lo sabe. Consolidar en
  `--border`, que ya existe y apunta a `--line`.
- **`PlantaHero.jsx` tiene 4 verdes `#16A34A` fuera del sistema** y cero tokens
  en todo el archivo. Es ilustración, no estado, así que se dejó; el spec lo
  mueve a `/nosotros` de todas formas. *(Borrado con `/nosotros` el 2026-09-27.)*
- **Los tintes `rgba()` siguen derivados del escalón -600.** Al 10% la diferencia
  con el -700 es de 4 puntos RGB sobre 255 — imperceptible — y re-derivarlos
  tocaría 25 sitios en seis archivos sin que se note. El test comprueba que el
  texto se lee sobre ellos, que es lo que importa.

---

## Taxonomía de tipo de proyecto (Tarea 1, cerrada el 2026-09-15)

Hecho: `src/lib/classify/tipo-proyecto.ts` con los cinco valores como constante
compartida, 18 tests, columnas `proceso.tipo_proyecto{,_confianza,_segundo,_version}`
(`drizzle/0024`) y backfill de las 90.622 filas. Reparto: acueducto 31.498,
alcantarillado 12.225, ptar 7.712, ptap 5.577, otros 33.610.

### 27. Clasificador cableado en la ingesta — ✅ resuelto 2026-09-15
`batchUpsertProcesos` calcula el tipo en cada corrida vía `columnasTipoProyecto()`
(`writers.ts`), tanto al INSERT como en el `ON CONFLICT DO UPDATE`. Se reclasifica
siempre y no solo al insertar, porque el objeto y la descripción cambian con la
fase del proceso y subir `CLASIFICADOR_TIPO_VERSION` tiene que poder reclasificar
sin un backfill aparte. Verificado de punta a punta contra la base con una fila
sintética: el INSERT clasifica, el upsert reclasifica al cambiar el objeto, y la
fila se borró después.

Lo cubre `src/__tests__/transform/writers-upsert-completo.test.ts`, que además fija
el invariante que la cabecera de `writers.ts` declaraba sin comprobar: **toda
columna no-PK se reescribe en el UPDATE**, salvo seis excepciones documentadas.
Sin eso, una columna nueva podía quedarse fuera del upsert y congelarse con el
valor de la primera corrida para siempre.

Detalle que vale para futuros guardias de este tipo: la primera versión de esa
prueba buscaba `excluded.<columna>` con `includes()` y no detectaba nada, porque
`excluded.tipo_proyecto` es subcadena de `excluded.tipo_proyecto_confianza`. Es
el mismo fallo que tenía el clasificador con «colector» dentro de «recolector».
Se comprueba por palabra completa, y se verificó que la prueba falla al quitar
una columna del UPDATE.

### 28. 7.496 filas llevan una etiqueta elegida, no leída
Son los "acueducto y alcantarillado" genuinos —planes maestros, reposición
conjunta de redes— donde ambos tipos tienen la misma evidencia genérica. Forzar
cinco valores obliga a elegir, y hoy gana `acueducto` por orden de lista: es
determinista y está documentado, pero es una convención, no una lectura. El tipo
descartado se guarda en `tipo_proyecto_segundo` (15.697 filas en total lo tienen),
así que la ficha puede decir "también alcantarillado" sin perder el dato.

Cambiar la regla es barato: invertir el orden en `PRECEDENCIA`, subir
`CLASIFICADOR_TIPO_VERSION` y correr `npm run db:tipo-proyecto --todas`.

### 29. `otros` es el 35% de los procesos abiertos
12.332 de 35.222. La faceta "Por tipo de proyecto" de la Tarea 2 mostraría "Otros"
como la barra más larga. Es honesto —son procesos del sector sin subsistema
identificable en el objeto— pero hay que decidir cómo se presenta antes de
construir esa tarjeta: ordenar por conteo pondría el cajón primero.

### 30. El clasificador etiqueta el SUBSISTEMA, no la naturaleza del contrato
Un "suministro de tablero de baja tensión" para una PTAR sale como `ptar`, y es
defendible: el contrato es de esa planta. Pero el usuario que filtra por PTAR
espera obra de PTAR, no el tablero eléctrico. Hoy no existe un eje que separe
obra / suministro / servicio / interventoría, y añadirlo es una decisión de
producto, no un arreglo. Si la vitrina lo necesita, es un segundo campo derivado
con el mismo patrón que este.

### 31. `raw_record` ocupa 247 MB con los payloads ya vacíos — ~200 MB recuperables
Medido el 2026-09-15: 129.007 filas y **0 con payload**, porque `vaciarPayloads`
ya los borró. El espacio nunca se devolvió al disco: un `DELETE`/`UPDATE` en
Postgres marca la tupla muerta pero no encoge el archivo. La base está en 505 MB
contra el techo de 500 MB del plan Free de Supabase, así que esto no es cosmético.

Recuperarlo pide `VACUUM FULL raw_record`, que toma un lock exclusivo y bloquea la
ingesta mientras dura — por eso no se hizo sin decidirlo. Es la palanca más grande
que queda para la cuota, muy por encima de retirar índices.

**Aviso para cualquier backfill futuro:** un `UPDATE` masivo de `proceso` (138 MB
de datos) puede añadir otros 138 MB de tuplas muertas y tumbar la base. El
backfill de esta tarea creció **1 MB** en vez de 138 porque va en lotes de 2.000
con `VACUUM` cada 5 — el vacuum no devuelve espacio al disco, pero deja que el
lote siguiente reescriba encima. Copiar ese patrón, no inventar otro.

---

## Rediseño de la portada (Tarea 2, en curso desde el 2026-09-15)

Hecho hasta ahora: la capa de agregados (`src/lib/secop/agregados.ts`), la clase
de entidad (`clase-entidad.ts`), las rutas facetadas (`facetas.ts` + tres
familias de rutas), la fila densa compartida (`src/components/secop/lista/`),
`/precios`, la ilustración movida a `/nosotros` y la limpieza de navegación.

### 32. Historial del bloqueo de la portada — hero construido 2026-09-26
`app/page.js` conserva sus diez secciones. El hero del rediseño es 5/12 de
mensaje y 7/12 de mapa departamental, y **no hay geometría en el repo**:
`data/dane/divipola.ts` es un crosswalk de nombres y códigos, `public/` solo
tiene un PNG. Decidido con el usuario el 2026-09-15: él aporta el TopoJSON, y
el mapa será **coropleta sin marcadores** — `geografia` no tiene coordenadas y
solo cubre 62 de los ~1.122 municipios, así que los puntos por municipio que
pedía el spec no se pueden pintar con datos reales.

Montar un hero provisional sin mapa significaría diseñarlo dos veces; por eso
está parado y no a medias.

**La geometría ya está** (2026-09-22): `data/geo/departamentos.geo.json`, los 33
departamentos sacados del MGN 2025 del DANE —3.740 coordenadas, 62 kB, el código
DIVIPOLA como texto— con `src/__tests__/geo/departamentos.test.ts` vigilando el
contrato y `docs/rediseno-2026-09/SPEC-GEOMETRIA-MAPA.md` explicándolo. Lo que
queda es construir el hero, que ya es trabajo de portada y no de datos.

### 33. El semáforo en la fila de la lista — ✅ resuelto 2026-09-15
`src/lib/secop/semaforo.ts` (modelo de vista puro) y
`src/components/secop/semaforo/` (pintura). Las rutas facetadas lo muestran en
las 25 filas de cada página.

**El quinto estado.** `verdict.ts` tiene cuatro —PASS, WARN, FAIL, UNKNOWN— y los
cuatro presuponen un perfil contra el que comparar. Sin perfil, que es como llega
cualquiera desde un buscador, pintar verde sería mentir: el verde dice "calificas",
no "el proceso es de acueducto". Se añadió `DATO`, la lectura ABSOLUTA que enuncia
lo que el proceso exige en cada eje sin juzgar a nadie. Ninguna compuerta sale en
PASS ni FAIL sin perfil, y hay un test que lo fija.

**Arregla de raíz el §22 en el componente nuevo:** el punto de "sin datos" usa
`--text-muted` (6,99:1 contra la tarjeta) y no `--border` (1,26:1). El componente
viejo —`clr-elig-seg--unknown` en `SecopExplorer`— sigue con el gris invisible; se
retira cuando la vitrina sustituya esa superficie.

**Dos diseños que probé y descarté por verlos en pantalla:**

1. La primera versión mostraba la palabra del estado en la fila densa, y salían
   cinco "EXIGE" seguidos: una columna entera para no decir nada. Ahora muestra el
   VALOR ("PTAR", "$50 M", "CESAR"), que es lo que distingue un proceso de otro.
2. Con el valor dentro, la fila decía **"$350 M" dos veces** —en la compuerta de
   cuantía y en su columna— y repetía zona y tipo. Se quitaron las columnas
   duplicadas y no el semáforo: el semáforo es lo que distingue al producto de un
   agregador, la columna era una cifra suelta. Eso desvía la fila del spec, que
   dibujaba cinco columnas; el motivo está escrito en la cabecera de
   `FilaProceso.tsx`, y cuando haya perfil la compuerta dirá el veredicto y la
   cifra podrá volver sin repetirse.

La fila mide 100px y no los 84 del spec: las cinco compuertas envuelven en tres
líneas dentro de sus 300px. Se deja así por legibilidad.

### 34. Ficha pública `/licitaciones/[slug]` — ✅ resuelta 2026-09-15
Existe, es pública e indexable, y las filas de las listas ya enlazan a ella. Con
`generateMetadata` (objeto + municipio + tipo), Schema.org `GovernmentService`,
canónica, `app/sitemap.ts` y `app/robots.ts` — el producto no tenía ninguno de
los dos.

Tres de sus nueve bloques salen con estado vacío honesto porque **no hay datos**:
requisitos del pliego, cronograma y documentos. Las cifras muestran 2 de 5. El
bloque de competidores sí tiene datos reales (27.035 registros históricos).

Queda de la Tarea 4: la versión **relativa** del semáforo (con perfil), el
**título global del sitio** y el **coste estimado de invocaciones** del ISR — las
tres las pedía el spec y no se hicieron.

### 35. La consulta por clase de entidad — ✅ resuelta 2026-09-15
Tardaba 2.612 ms: el `CASE` de expresiones regulares se evaluaba en el JOIN, una
vez por proceso (21.262 veces para ESP), cuando la clase depende solo de la
entidad. Pasado a subconsulta sobre `entidad` (4.223 filas): **363 ms**, con
totales idénticos.

Queda un resto medido y aceptado: el AGREGADO de la portada
(`procesosPorClaseEntidad`) sigue en ~800 ms. Ahí el mismo truco no sirve —se
probó, 884 ms contra 783, peor— porque hacen falta todas las clases de todos
modos y no hay nada que podar. Con ISR de 6 horas se paga una vez por ventana.

### 36. Formato del repo — ✅ resuelto 2026-09-15
Siete archivos ajenos a este trabajo no pasaban Prettier y el CI lo exige, así
que cualquier PR habría fallado antes de que nadie mirara el contenido. Se
formatearon: `db-search.ts`, `ProcesosTicker.jsx`, `S5DarkClosing.jsx`,
`app-url.test.ts`, `writers-campos.test.ts`, `corte-raw-record.ts` y
`rellenar-columnas.ts`. Son cambios solo de formato.

**El CI corre `npx prettier --check .` — el repo ENTERO, no solo `src/` y
`app/`.** Comprobarlo con un glob más estrecho da un falso verde: así se colaron
los dos de `scripts/`, que solo aparecieron cuando el PR ya estaba abierto.
Verificar con el mismo comando que el CI, no con uno parecido.

---

## Traspaso

El estado completo del rediseño —qué falta, qué lo bloquea, qué decisiones no hay
que deshacer y qué trampas tiene el entorno— está en
[docs/rediseno-2026-09/TRASPASO.md](docs/rediseno-2026-09/TRASPASO.md). Ese
documento es el punto de entrada para retomar el trabajo desde cero.

### 37. El PNG de la planta pesa 994 kB — el 57% de la portada actual — ✅ resuelto 2026-09-26
Medido en producción el 2026-09-15: `public/planta-tratamiento.png` son 994 kB de
los 1.753 kB que pesa la portada en móvil. El rediseño ya lo sacó de ahí —la
ilustración se movió a `/nosotros`— así que la portada nueva parte con casi un
mega menos, pero **el archivo sigue pesando lo mismo, solo que en otra página**.

Optimizarlo (WebP/AVIF, o `next/image` con `sizes`) es trabajo pendiente, y ahora
cuesta menos decidirlo porque afecta a una página secundaria y no a la puerta de
entrada.

**Resuelto el 2026-09-26:** `PlantaHero.jsx` sirve un `<picture>` con AVIF
(48 kB) y WebP (67 kB), y el PNG (1.017 kB) queda solo de respaldo para
navegadores sin ninguno de los dos. Los tres conservan la transparencia. El
`<img>` lleva `width`/`height` para reservar el hueco. Las versiones se
generaron con `sharp` fuera del repo (sin dependencia nueva): si cambia el PNG
hay que regenerarlas.

De la misma medición: once archivos de fuente, 181 kB, de las cinco familias que
carga `layout.js`. Con la portada nueva conviene comprobar si se usan las cinco;
cada familia que sobre son 30-45 kB en la ruta crítica.

Lo demás de la portada en producción está bien: TTFB 36 ms, FCP y LCP 384 ms,
CLS 0. El margen está en el peso, no en el tiempo.

### 38. Las 5 FK hacia `raw_record` están en el esquema pero no en la base (2026-09-19)
Encontrado al marcar como abandonado el corte de `raw_record`
([runbook](docs/runbook-corte-raw-record.md)). El esquema Drizzle declara cinco
foreign keys hacia `raw_record.id` (`quarantine.ts`, dos en `hechos.ts`, dos en
`aqualicita.ts`) y **la base viva no tiene ninguna**. No hay constancia de cuándo
ni de quién las soltó: el `TRUNCATE` del corte nunca se ejecutó (129.007 filas),
pero el script suelta las FK antes, en sentencias separadas.

Sin ellas, nada impide referencias rotas, y ya las hay: 55 en `proceso`, 1 en
`contrato`, **las 1.431** de `al_proceso_evento` y **13.606** de
`al_oferentes_historico`. Las 55 huérfanas de `proceso` son **exactamente** las 55
filas sin `url` (verificado fila a fila). Sin su `raw_record` no hay de dónde sacar
la URL: el transform y el relleno de columnas la leen del payload.

Decidir entre dos caminos, no recrearlas a ciegas:
(a) recrearlas, decidiendo antes qué hacer con las huérfanas. El `set null` que
propone el runbook borra la procedencia de todos los eventos de proceso;
(b) quitarlas del esquema, si `raw_record` ya es un buffer (el payload se vacía
tras el transform) y la procedencia no se va a exigir por integridad referencial.
Hasta decidirlo, un `drizzle-kit push` intentaría crearlas y fallaría por las
huérfanas.

### 39. Borrar una cuenta en Auth no borra sus datos hasta que el correo vuelve (2026-09-19)
`syncUsuario` ya no revienta cuando un correo se registra otra vez tras borrar su
cuenta en el dashboard de Supabase: borra el espejo huérfano de `usuario` y, por
las FK en cascada, sus datos (ver CLAUDE.md §4). Pero eso solo ocurre **si el
correo vuelve a registrarse**. Mientras tanto la fila y todo lo que cuelga de ella
se quedan en la base sin dueño que pueda entrar. El 2026-09-19 no había ninguna
(`usuario` 2, `auth.users` 4, huérfanas 0).

Queda abierto:
- Un trigger `AFTER DELETE ON auth.users` que borre la fila de `usuario` en el
  momento del borrado. Es la corrección de raíz, pero es una migración que toca el
  esquema `auth` de Supabase y hay que probarla en una rama antes de la base viva.
  El arreglo de `syncUsuario` sigue haciendo falta con o sin trigger: cubre las
  huérfanas que ya existan.
- Los archivos que la cuenta subió a Supabase Storage (`documento.ruta_storage`,
  bucket `contracts`) no se borran con la fila: la cascada solo alcanza a esta
  base.

---

## Incidente: el pooler agotado tumbó producción (2026-09-22)

### 40. El pooler está en modo sesión con 15 conexiones — ✅ resuelto el 2026-09-22

**Resuelto el mismo día.** `DATABASE_URL` pasó al puerto 6543 (modo transacción)
en Production, en Preview y en local, con `DATABASE_URL_SESSION` (5432) reservada
para drizzle-kit. Se aprovechó para rotar la contraseña de la base, que se había
expuesto en una conversación. Verificado tras el redespliegue: siete rutas a 200
y **24 peticiones simultáneas contra rutas que consultan la base, 24 en 200** —
donde quince bastaban para tumbarlo todo. El procedimiento y cómo deshacerlo, en
`docs/runbook-pooler-modo-transaccion.md`.

Queda en pie la lección de abajo, que es lo que importa de este apartado.

**Qué pasó.** Al desplegar la vitrina (PR #43), todas las rutas que consultan la
base empezaron a dar 500 — incluidas las 43 facetadas, que aquel cambio no
tocaba. Las páginas sin base (`/`, `/nosotros`, `/diagnostico`) siguieron a 200.
El error, leído desde la propia base:

```
(EMAXCONNSESSION) max clients reached in session mode
max clients are limited to pool_size: 15
```

No era un fallo del código: la consulta se ejecutó a mano contra la base viva con
el driver de producción y devolvió sus 35.518 filas. Lo que faltaban eran
conexiones, y faltaban también para un portátil conectándose desde fuera.

**Qué lo disparó.** El PR #43 convirtió `/licitaciones` y
`/licitaciones/adjudicados` en rutas renderizadas **en cada visita**
(`dynamic = "force-dynamic"`), porque sin segmento dinámico Next las
prerenderiza en el build y el build no puede leer `DATABASE_URL`, que en Vercel
está marcada como secreta y solo llega al runtime. Con un pooler de 15 plazas en
modo sesión, cada instancia caliente de Vercel se queda con la suya y no la
suelta: basta muy poca concurrencia para agotarlo.

**Cómo se resolvió.** Revirtiendo el merge. El despliegue nuevo tumba las
instancias calientes, que es lo que de verdad libera las plazas, y el código
vuelve a no abrir conexión por visita. Producción recuperó las ocho rutas
comprobadas en el primer intento tras el despliegue.

**La lección, que es más ancha que este incidente.** La decisión de que ninguna
ruta pública lea `searchParams` —§4.7 del traspaso— estaba escrita como una
cuestión de coste: cada visita, una invocación facturable. Resulta que también
protegía el pooler. Mientras siga en modo sesión con 15 plazas, **ninguna ruta
con tráfico puede ser dinámica**, y el margen para funciones concurrentes es
mucho menor de lo que parece.

**Lo que hay que decidir antes de volver a montar la vitrina:**

1. **Pasar `DATABASE_URL` al modo transacción de Supabase** (puerto 6543 en vez
   de 5432). Es el modo pensado para serverless: no reserva una conexión por
   instancia. Es la corrección de raíz, y es tocar la configuración de la base
   viva, así que se prueba antes.
2. Si el pooler se queda como está, la vitrina tiene que volver a ser estática, y
   entonces hay que resolver el prerender sin base: o exponer `DATABASE_URL` al
   build —con su coste de seguridad, porque está marcada como secreta por algo—
   o tolerar el fallo en el build, que deja la página vacía hasta la primera
   revalidación.

El trabajo del PR #43 no se perdió: la rama `vitrina/fichacard-y-listado` sigue
entera, con sus 976 tests, y vuelve a entrar en cuanto esto se decida.

### 41. La verificación local corre contra otro driver que producción

`.env.local` tiene `DB_DRIVER=node`, así que todo lo que se prueba en local va
por `node-postgres` mientras producción usa el driver serverless de Neon sobre
WebSocket. En este incidente no fue la causa —las consultas funcionan con los
dos—, pero es un punto ciego real: ninguna verificación local ejerce el camino
que produce el fallo.

### 42. El build depende de que Google Fonts responda (2026-09-22) — ✅ resuelto 2026-09-26

El job `lint` del PR #45 —un cambio de **solo documentación**— falló así:

```
app/layout.js
An error occurred in `next/font`.
TypeError: Cannot read properties of null (reading '1')
    at @next/font/dist/google/loader.js:112:78
```

Relanzado sin tocar nada, pasó. No fue el cambio: fue que Google Fonts no
respondió como esperaba el cargador en ese momento.

**Por qué importa.** `app/layout.js` carga **cinco familias** con
`next/font/google` —Orbitron, IBM Plex Mono, Inter, JetBrains Mono e IBM Plex
Sans Condensed, once archivos de peso en total— y no hay ni un `.woff2` en el
repositorio. Cada build, en CI y en Vercel, sale a la red a buscarlas. Cuando
esa petición falla, el build falla entero: en CI bloquea el merge, y en Vercel
bloquea el despliegue. Un cambio que no toca nada se queda en rojo por algo
que no controlamos.

**Salida.** Versionar las fuentes y pasar a `next/font/local`. Quita la
dependencia de red del build y además toca un punto que el traspaso del
rediseño ya tenía anotado (`docs/rediseno-2026-09/TRASPASO.md` §6 ter): esas
cinco familias son **181 kB en once archivos** en la ruta crítica, y conviene
revisar si de verdad hacen falta las cinco. Las cinco son SIL Open Font
License, así que incluirlas en el repositorio no tiene problema de licencia.

**Mientras tanto**, si un build falla con ese error, relanzar el job resuelve.
Pero relanzar no es un arreglo: es saber que esto vuelve.

**Resuelto el 2026-09-26** (volvió a pasar en el PR #61). Las fuentes están
versionadas en `app/fonts/` y se cargan con `next/font/local`: el build ya no
sale a la red (verificado con `next build` en un entorno sin acceso a Google
Fonts). Se quedaron las tres familias que se usan —Inter (variable), JetBrains
Mono 400/500 e IBM Plex Sans Condensed 600/700—: Orbitron no tenía
consumidores y IBM Plex Mono duplicaba a JetBrains Mono (`--mono` apunta ahora
a esta). De **once archivos y 181 kB a cinco y 130 kB**. Los woff2 son el
subconjunto latin de `@fontsource` (SIL OFL, licencias en `app/fonts/OFL-*.txt`).

### 43. El prefiltro SQL descarta los procesos sin valor antes del veredicto (2026-09-21) — ✅ resuelto 2026-09-26
`cuantiaGate` ya no da FAIL cuando el valor es 0 —el "sin dato" del SECOP— sino
UNKNOWN (`src/lib/secop/monto.ts`). Eso arregla el veredicto de un proceso
concreto (`/api/secop/verdict`, la ficha, el semáforo público), pero **no hace
que esos procesos aparezcan en `/mis-coincidencias` ni en las alertas**: hay un
segundo filtro, antes del veredicto, en `getMatchesForPerfil`
(`src/lib/matching/get-matches-for-perfil.ts:22`), que pasa
`valorMin: perfil.cuantiaObjetivo.minCop` a `searchProcesosDb` y se traduce en
`valor_estimado >= minCop` (`db-search.ts:159`). Con cualquier `minCop > 0` —el
caso normal— las 9.163 filas abiertas con `valor_estimado = 0` no llegan nunca al
motor de matching.

Decidir, que es producto y no solo código:
(a) que el prefiltro incluya el "sin dato" (`valor_estimado >= minCop OR
    valor_estimado <= 0`) y que el usuario los vea con la cuantía en UNKNOWN,
    ordenados detrás de los PASS/WARN — es coherente con el arreglo de la
    compuerta y con "no afirmar lo que no se sabe";
(b) dejarlos fuera a propósito, y entonces decir en la UI que el filtro de
    cuantía excluye los procesos sin presupuesto publicado. Hoy no se dice.

El volumen no es marginal: son 9.163 de los procesos abiertos. Con `minCop = 0`
sí llegaban, y hasta el 2026-09-21 entraban con un **PASS falso** ("valor dentro
de tu rango objetivo", porque `0 >= 0`); ahora entran como UNKNOWN.

**Resuelto (2026-09-26): (a), pero detrás.** La (a) literal tenía una trampa:
`getMatchesForPerfil` pide solo 25 procesos por fecha, así que los sin dato
habrían desplazado a coincidencias que sí cumplen. `SecopQuery.incluirSinValor`
(solo Postgres) los deja pasar y los **ordena detrás** de los que cumplen el
mínimo: solo ocupan las plazas que sobren. Entran con la cuantía en UNKNOWN y la
tarjeta y el correo dicen "Sin presupuesto publicado" en vez de "$0"
(`formatValorProceso`). El explorador no cambia: allí "valor mínimo" es un filtro
explícito del usuario. Probado contra PGlite
(`db-search-sin-valor.db.test.ts`).

### 44. La ficha ofrece "Activar alerta para procesos como este" y la alerta no se entrega (2026-09-26) — ✅ mitigado el mismo día
El botón principal del cierre de la ficha (`app/licitaciones/[slug]/page.tsx`,
§9) lleva a `/cuenta` para activar una alerta, pero el envío no llega en
producción (§0 y §21 de este documento). La portada ya no lo promete (sección
"La Ficha Viva"); la ficha sí. Salidas: matizarlo en la propia ficha como se
hizo en `/cuenta`, o cambiar el CTA principal por "Completar mis datos" hasta
que el §0 se resuelva. Es lo primero que encontrará una prueba de uso que
intente seguir un proceso.

**Mitigado el 2026-09-26** por la segunda salida: el cierre de la ficha vive en
`src/components/secop/ficha/CierreFicha.tsx` y su botón principal es "Completar
mis datos: diagnóstico sin cuenta" → `/diagnostico`. **Al resolver el §0**,
devolver la alerta a ese componente (y ajustar `CierreFicha.test.tsx`).

**Lo mismo en la portada (2026-09-26).** Los puntos 24 ("No te pierdas los
cambios", tarjeta con CTA a alertas) y 25 ("Crear alerta gratis" junto a "Ver
fichas de procesos") de la lista de mejoras esperan al §0. Mientras tanto, el
CTA secundario del hero lleva al diagnóstico sin cuenta
(`HeroTerritorial.jsx`), y un test comprueba que el hero no dice "alerta". Al
resolver el §0: cambiar ese CTA, montar la tarjeta y quitar esa aserción.

**"Cómo funciona" (`S3Motor.jsx`) tiene tres pasos desde el 2026-09-26**, todos
sin cuenta: llegar a un proceso, leer su ficha y medir tu preparación. El
runbook de correo (`docs/runbook-correo-y-alertas.md`) dice que al resolver el
§0 se vuelva a poner "el paso 04 «aviso diario»" en ese archivo: ahora sería un
cuarto paso nuevo, no la vuelta de uno que se quitó.

**Prueba social (punto 26 de la lista de mejoras): fuera, por falta de datos.**
No hay testimonios, logos ni cifras de usuarios verificables. Si algún día se
cuenta "N empresas usan AquaLicita", que sea de la base y con un mínimo por
debajo del cual no se pinta.

### 45. Rendimiento de la portada: medido y con presupuesto en CI (2026-09-26)
Lighthouse 12, móvil simulado (4G lenta + CPU ×4), build de producción local
**sin base de datos** —así que sin ticker ni mapa con datos: con datos reales el
peso sube algo—.

| | Antes | Después (mediana de 3) |
|---|---|---|
| Rendimiento | 91 | **96** |
| LCP | 3,2 s | **2,7 s** |
| CLS | 0 | 0 |
| Peso total | 310 KiB | 289 KiB |

El LCP es el `<h1>` del hero, y el 86 % era *render delay*: en la estimación de
Lighthouse el titular depende de todo lo precargado. El LCP **observado** era
1,3 s, igual al FCP. Lo que se hizo: IBM Plex Sans Condensed deja de
precargarse (`preload: false` en `app/layout.js`), porque ya no aparece en la
parte visible de la portada. Accesibilidad según Lighthouse: 100.

**Presupuesto en CI** (`npm run presupuesto`, paso del job `lint` después del
build): JS de primera carga de `/` ≤ 125 kB gzip (hoy 118,3) y fuentes
precargadas ≤ 100 kB (hoy 89,1). Sin dependencias: lee `.next/`. LCP y CLS no
entran en CI porque exigen un navegador y varían entre máquinas; Lighthouse CI
lo resolvería, pero es una dependencia nueva y esa decisión es del usuario
(`docs/CONDUCTA.md` §2).

**Queda:** LCP 2,7 s sigue por encima de los 2,5 s de "bueno". Lo siguiente
con más efecto sería medir con datos reales en el preview de Vercel.


### 46. Vista por municipios — planificada, sin ejecutar (2026-09-26)
Sigue bloqueada por datos: `geografia` cubre unos 60 de los ~1.122 municipios y
no hay geometría municipal. El plan, con los pasos y lo que necesita del dueño
de la base, está en `docs/rediseno-2026-09/PLAN-VISTA-MUNICIPAL.md`. Dos cosas
que no estaban anotadas: `geografia_alias` se indexa solo por nombre, así que
cargar el DIVIPOLA completo haría que los municipios homónimos se pisen (La
Unión, San Pedro, Villanueva…), y la ubicación es la **sede de la entidad**, que
a nivel municipal concentra en la capital lo que contrata una gobernación. Hay
que medir eso antes de dibujar nada.

### 47. Calendario de cierres — aparcado (2026-09-26)
Punto 44 de la lista de mejoras. Solo 132 procesos tienen fecha de cierre, menos
del 0,4 % de los abiertos, y por eso la decisión A (AUDITORIA-SPECS-LANDING-MAPA
§9.1) quitó la pestaña "Cierran pronto". Un calendario con esos 132 daría a
entender que el resto no cierra. **Se retoma si la cobertura de la fecha de
cierre sube**, cosa que hay que medir en la base (y ver si sale de otra columna
del SECOP, como la fecha de recepción de ofertas o el cronograma).

### 48. Informe mensual: la captura de correo espera al §0 y al §18 (2026-09-26)
Punto 46 de la lista de mejoras. `/informe` ya existe y se descarga sin pedir
nada. La idea original era darlo a cambio del correo; eso queda para cuando haya
política de tratamiento publicada (§18, que pide la autorización de la Ley 1581)
y correo que entregue (§0). Entonces: formulario con casilla de autorización,
tabla nueva con `.enableRLS()` y envío del informe.


### 49. Limpieza de huérfanos: resuelto salvo decisión de tabla (2026-09-27)
Se borró todo lo que nada llamaba: archivos sin importador, CSS del tema séptico,
`/api/mercado/waitlist`, `/api/al/sanciones/[nit]`, el clasificador binario
(`classify/classifier.ts` y compañía), `config/smmlv.ts` y tres funciones sueltas
(`versionesEnHistorial`, `municipioFromLocalizacion`, `assertExtractable`). Tres
cosas no se borraron a propósito:

- **La tabla `lista_espera_mercado`** sigue en el esquema aunque su endpoint ya
  no existe. Quitarla del esquema genera un `DROP TABLE` en la próxima migración
  y borra filas de la base viva: decisión del usuario, no de una limpieza.
- ~~**`clearOferentePerfil()` no la llama nadie, y eso es un fallo, no código
  sobrante.**~~ *Resuelto el 2026-09-27 (PR #86): `/logout` responde con
  `Clear-Site-Data: "storage"` y los botones de cerrar sesión la llaman antes de
  enviar.* `SecopExplorer` guarda en `localStorage` el perfil que baja del
  servidor, y `/logout` no lo borra: en un navegador compartido la siguiente
  persona ve el perfil de la anterior. Es el mismo caso que ya se cerró para el
  `session_token` del diagnóstico. Arreglarlo es llamarla al cerrar sesión.
- **Lo que solo usan los scripts** (`al/historico/backfill.ts`,
  `al/matching/red-sectorial.ts`, `archivo/exportar.ts`) y los ayudantes de test
  (`clearDatasetIdCache`, `versionesRegistradas`, `CAPACIDADES`,
  `design/contraste.ts`) sí tienen quien los llame.


### 50. Lo que deja la portada esencial (2026-09-28)
PR 2 de `docs/superpowers/plans/2026-09-27-portada-esencial.md`. Tres cosas
quedan a medias a propósito, para no mezclar la limpieza de datos con el
cambio visual:

- ✅ **Serie semanal retirada de `/api/departamento/[dpto]/resumen`**: ya no se
  pintaba en la portada; se eliminó su consulta, respuesta y pruebas específicas.
  Se conserva la consulta de los tres procesos destacados.
- **`agregadosPortada()` sigue calculando `tipos` y `clasesEntidad`**, que la
  portada ya no pinta (`app/page.js` solo lee `departamentos` y
  `totalAbiertos`). Son dos `GROUP BY` de más en cada revalidación (6 h).
  `procesosPorTipo()` lo siguen usando las facetas.
- **El criterio 2 del spec (≤ 12 cifras en el primer pliegue) no se cumple:
  quedan 17.** La leyenda del mapa conserva sus seis escalones con los rangos
  («100–499», «1.500–2.999»…), que suman 9. La maqueta que fijó el criterio
  pintaba solo los extremos; se prefirió que la escala se pudiera leer.


### 51. Hero v2: lo que queda abierto (2026-09-28)
Traspaso «Hero de la portada v2»: vista país al llegar, un solo botón (el del
resultado), cabecera del mapa con la sede de la entidad y semáforo absoluto en
los destacados.

- ✅ **No cabía en 1366×768.** Con tres destacados y cinco compuertas el
  resultado terminaba a 892 px (124 px bajo el pliegue). Tras el primer recorte
  del traspaso (`.lead` a 15px, `.resultado` con `margin-top: 16px`), el usuario
  eligió el 2026-09-29 **dos destacados y sin Habilitación** en el semáforo del
  hero (siempre «sin datos» ahí; la ficha conserva las cinco). Medido con un
  departamento elegido: 762 px en 1366×768 y 765 px en 1440×900.
- **Se hizo sin tocar el backend** (decisión del usuario, 2026-09-30). El
  traspaso pedía tres cosas que lo necesitan y quedaron fuera; cada una es una
  lectura, sin esquema ni migración:
  - **Destacados en la vista país.** Una variante sin departamento de
    `resumenDepartamento()` (mismo criterio, `leftJoin` a `geografia` para
    contar los procesos sin geografía), calculada en `app/page.js`.
  - **Compuerta Plazo con dato.** Añadir `estado_apertura` y `fecha_recepcion`
    a la consulta de destacados y a `ProcesoResumen`; `mapApiItem` ya los lee.
  - **«SECOP II · actualizado el …».** `max(finished_at)` de `sync_log` para
    `secop_ii_procesos` con estado `ok`/`partial`.
  Si se retoma: sin base, el cliente de Neon dejaba colgadas en frío las
  consultas lanzadas en paralelo y el prerender de `/` agotaba los 60 s. No
  esperarlas si fallan los agregados (que usan `Promise.all` y rechazan en el
  primer error). La versión completa está en el commit `10a15bc` (PR #98).
- ✅ *(Obsoleto el 2026-10-02: el semáforo y el gancho salieron del hero, §52.)*
  **Con perfil, el semáforo sigue siendo absoluto y el gancho «Crea tu perfil»
  se sigue viendo.** Debería pasar a relativo y ocultarse el gancho, como hace
  `SemaforoConPerfil` en la ficha. Fuera de alcance.

### 52. Hero «Explora el mapa»: lo que queda abierto (2026-10-02)
Spec y plan: `docs/superpowers/{specs,plans}/2026-10-02-hero-mapa-ficha.md`. El
§51 de arriba (vista país, Plazo con dato, «actualizado el …») ya no aplica tal
cual: la portada llega a un departamento y la tarjeta no pinta compuertas.

- **Orden del foco en móvil.** Debajo de 900 px se ve mensaje → mapa →
  resultado, pero el DOM va mensaje → resultado → mapa (como desde el
  2026-09-27). Se dejó así a propósito: en escritorio el teclado llega a «Ver
  ficha» sin cruzar los 33 enlaces del mapa. Si se cambia, medirlo en los dos
  anchos.
- **Comparación con datos reales.** La verificación en navegador del
  2026-10-02 se hizo con cifras ficticias sobre la geometría real (sin base en
  el entorno). Revisar el preview del PR con la Supabase viva: alto real de los
  objetos más largos y el departamento inicial.
- **Peso.** El JS de primera carga de `/` bajó de 113,0 a 109,1 kB gzip al
  salir el semáforo del hero (`npm run presupuesto`).

### 53. Hero con cinco minifichas: lo que queda abierto (2026-10-04)
Spec: `docs/superpowers/specs/2026-10-04-hero-cinco-minifichas.md`. El §52 de
arriba queda sustituido: ya no hay tarjeta única, lista de departamentos ni
enlaces del mapa a las facetas.

- **`/api/departamento/[dpto]/resumen` se quedó sin consumidor.** Lo pedía la
  tarjeta única del hero. Se conserva (ruta pública, y su consulta se prueba
  contra PGlite) hasta decidir si se retira con un 308 o lo reusa otra página.
  Lo mismo el componente por defecto de `FichaDepartamento.jsx`: el comparador
  solo usa sus dos helpers.
- **Un fallo de la base se cachea 6 h.** Si `muestraPortada()` falla al
  regenerar la portada, el HTML con «No pudimos cargar los procesos» vive hasta
  la siguiente regeneración, igual que el mapa gris de antes. No hay botón de
  reintento porque la selección viaja en el HTML y no hay endpoint que volver a
  pedir; añadir uno sería una ruta pública nueva.
- **Ubicación solo departamental en el mapa.** La base guarda el municipio de
  la entidad, pero no sus coordenadas: el mapa ancla en el departamento y la
  etiqueta dice el departamento; el municipio solo sale en la tarjeta. Pintar
  ciudades exigiría una tabla de coordenadas DIVIPOLA (fuente nueva, fuera de
  alcance).
- **Comparación con datos reales.** La verificación en navegador se hizo con
  procesos ficticios sobre la geometría real (sin base en el entorno). Revisar
  el preview del PR con la Supabase viva: proporción de procesos con
  `referencia`, objetos y entidades más largos, y que el sorteo sobre ~35 mil
  abiertos no pese (`ORDER BY random()` con top-N; una consulta cada 6 h).
- **Peso.** El JS de primera carga de `/` quedó en 105,6 kB gzip
  (`npm run presupuesto`), desde 109,1: salieron el buscador y el resumen.

### 54. Vitrina, fase 0: lo que queda abierto (2026-10-04)

- **El conteo «N procesos abiertos» incluye los de recepción vencida.** Es
  `condicionAbierto()`, la definición común, y no se cambió: esos procesos solo
  bajan al final del orden y su tarjeta dice «CERRADO A OFERTAS». Medir cuántos
  son antes de decidir si la definición común debe mirar `fecha_recepcion`.
- **Sin medir qué parte de los abiertos es `otros` o sin tipo.** La fase 0 los
  ordena detrás; si son muchos, la fase 1 puede ofrecer un filtro.
- **El clasificador marca PTAR un contrato de ingeniería química** de la
  Universidad Nacional (`CO1.REQ.11144709`, visto en la vitrina). Revisar con el
  plan propio que exige tocar el clasificador.
- **Los nombres propios que no son el municipio o el departamento del proceso**
  quedan en minúscula al pasar un objeto en MAYÚSCULAS a minúscula de oración
  («Alcantarillado - san jeronimo»). Límite aceptado frente a la tarjeta que
  gritaba.
- **Dos buscadores con dos definiciones de «abierto»** — CERRADO el 2026-10-05.
  La vitrina (`/licitaciones`) es el único buscador: absorbió del buscador
  guiado de #109 el tipo agrupado por sistema (`tipo=potable|residual`), la
  actividad y la búsqueda por número (abiertos y cerrados, exactos primero), y
  todo usa `condicionAbierto()`. El modal del hero envía a `/licitaciones`;
  `/licitaciones/explorar` redirige con 308 traduciendo sus parámetros
  (`desdeExplorar`). Salieron `GET /api/secop`, `POST /api/secop/probe`,
  `SecopExplorer`, `ProcessList`, `ProcessDetail`, `RupWizard`,
  `ResultadosBusquedaServidor`, `parse-query.ts`, `busqueda-navegacion.ts`,
  `cached-db-search.ts`, la búsqueda en vivo contra Socrata de `client.ts` y
  el sondeo de `document-access.ts`. Quedó sin consumidor `GET /api/diagnostico`
  (el escalón para las tarjetas del explorador); `POST` lo sigue usando
  `/diagnostico`. «Guardar» pasó a la vitrina en el mismo cambio.
- **Fase 3 de la vitrina en espera** (2026-10-04). La alerta desde la vitrina,
  el tipo de obra en los filtros guardados y «Para ti» viven en la rama
  `claude/vitrina-fase3` (#112). «Seguir» se sustituyó por el «Guardar» de
  `/mis-procesos`, que ya está en `main`. Necesitan la migración `0025` (una
  columna nula en `al_filtros_usuario`), y la Supabase viva está al límite del
  plan. **No fusionar esa rama sin aplicar antes la migración**: Drizzle lee
  todas las columnas de la tabla, así que sin ella fallaría también el cron de
  filtros que ya existe.
- **Fase 1b: el encaje de la tarjeta hace una petición por página** (2026-10-04).
  `POST /api/vitrina/encaje` con los 9 ids; no se cachea porque depende del
  perfil. Si el tráfico crece, se puede calcular en el navegador con los
  requisitos públicos, pero hoy el veredicto vive en el servidor.
- **«Cierre en N días» en las páginas ISR de la vitrina** (`/licitaciones/pagina/N`)
  se calcula al generar la página, que vive hasta 6 h: cerca de medianoche puede
  ir un día por detrás. La base `/licitaciones` es dinámica y no lo sufre.


### 55. «Abierto» = recepción vigente: lo que queda (2026-10-05)
PR 1 del plan `docs/superpowers/plans/2026-10-05-ficha-viva-ciclo-de-vida.md`.
`condicionAbierto()` exige ahora `fecha_recepcion` igual o posterior a hoy en
Colombia (medido: de 36.088 «abiertos» solo 128 la tenían; el 98 % era régimen
especial sin fecha). Queda:
- ~~**`db-search.ts`** sigue con su propia noción de abierto.~~ **Resuelto el
  2026-10-06** (rama `claude/coincidencias-abiertas`): el matching
  (`getMatchesForPerfil`, `getMatchesForPerfilMinimo`), y con él
  `/mis-coincidencias`, las alertas diarias y la vista previa del perfil, piden
  `recibeOfertas: true`, que aplica `condicionAbierto()`. Pedían
  `apertura: "Abierto"` a secas: entraban seleccionados, en evaluación y
  régimen especial sin fecha. `apertura` sigue existiendo en `SecopQuery`, pero
  ya no lo usa ningún llamador de producción.
- **La ficha individual** sigue diciendo «Abierto a ofertas» con
  `estado_apertura`; lo corrige el PR 2 (etapa única).
- **La portada puede quedar con menos de cinco minifichas** si un día hay menos
  procesos con recepción vigente y ancla en el mapa. Se acepta: pinta los que
  haya. Vigilar tras cada ingesta fallida.
- **`landingStats.ts`** cuenta abiertos contra Socrata con `estado_apertura` a
  secas; no se usa en la portada desde el 2026-09-28, pero si vuelve, debe usar
  la regla nueva.

### 56. Etapa del proceso en la ficha: lo que queda (2026-10-05)
PR 2 del plan `docs/superpowers/plans/2026-10-05-ficha-viva-ciclo-de-vida.md`.
La ficha calcula la etapa con `etapaDeProceso()` (`src/lib/secop/etapa.ts`) y
pinta «Revisa antes de confiar» con las contradicciones C1–C7. Queda:
- **`contrato` no tiene índice por `proceso_id`.** `contratosDeProceso()` barre
  ~39.000 filas por ficha regenerada (ISR 12 h). Aceptable hoy; si la ficha pasa
  a dinámica o el Radar la usa por página, crear el índice con una migración.
- **La tarjeta de la vitrina, el Radar y la minificha** no usan aún la etapa.
  En la pestaña «abiertos» no hace falta (solo hay procesos que reciben ofertas
  desde el PR 1), pero sí en «adjudicados» y en la búsqueda por número, que
  encuentra también cerrados.
- **La descripción de la página (`generateMetadata`)** sigue citando el estado
  del SECOP; no consulta contratos para no duplicar la consulta.
- **Contratista, valor del contrato, prórrogas, adiciones y pagos** son el PR 3
  («Cómo se contrató»), con la exclusión de personas naturales.

### 57. Ficha en ejecución y filtro de etapa: lo que queda (2026-10-06)
PR 3 del plan `docs/superpowers/plans/2026-10-05-ficha-viva-ciclo-de-vida.md`.
«Cómo se contrató» (`src/lib/secop/como-se-contrato.ts`) y el filtro de etapa de
la vitrina (`condicionDeEtapa()` en `vitrina.ts`). Queda:
- **El filtro y la ficha pueden discrepar en procesos con varios contratos**: el
  filtro acepta el proceso si **algún** contrato con NIT está en la etapa; la
  ficha calcula la etapa con el de firma más reciente, sea cual sea el
  contratista. Raro (879 procesos con más de un contrato, M1c).
- **El filtro de etapa no tiene caché**: es una consulta con semijoin sobre
  `contrato` (~39.000 filas) por visita. Si se usa mucho, el índice por
  `proceso_id` de §56 lo abarata.
- **«OTRO» en `tipo_documento` (284 contratos) se trata como persona natural.**
  Si se mide qué hay dentro y resultan ser personas jurídicas, se pueden incluir.
- ~~**La búsqueda por número** sigue pintando la pastilla desde `estado_actual`
  (§56).~~ **Resuelto el 2026-10-06** (rama `claude/etapa-busqueda-numero`):
  `conEtapaCalculada()` en `vitrina.ts` lee los contratos de la página con
  `contratosDeProcesos()` (una consulta) y pinta `etapaDeProceso()`; lo que
  recibe ofertas conserva su cuenta atrás. Sin Radar ni encaje en esa búsqueda.
  Sigue pendiente: la tarjeta de la pestaña «adjudicados» y la de la búsqueda por
  número muestran «Adjudicado a X» con `proceso.adjudicatario`, que puede ser
  una persona natural (anterior a la decisión del 2026-10-05; no se tocó aquí).
- **«OTRO» se mide con `scripts/sql/medir-tipo-documento-otro.sql`.** En la
  muestra local el único caso es una S.A.S.: puede que «OTRO» sean empresas.

### 58. Datos que faltan en la ficha: PAA, CDP, garantías, recursos, modificaciones, documentos y lugar de ejecución (2026-10-06)
Spec en borrador: `docs/superpowers/specs/2026-10-06-ficha-viva-datos-nuevos.md`.
Hallazgo: fuentes de recursos, saldo de CDP, duración, ofertas recibidas,
liquidación y anticipo **ya llegan** en los dos conjuntos que se ingieren y el
transform los descarta. Lugar de ejecución, modificaciones, garantías, PAA y
documentos son conjuntos aparte, sin verificar (datos.gov.co bloqueado desde el
entorno del agente). Esperan: M11 (`scripts/sql/medir-espacio-ingesta.sql`), M12
(esquema de cada conjunto, desde el navegador) y las decisiones D1–D5.


### 59. Recuperación de contraseña (2026-10-12): implementada, falta validarla en vivo
Al probar el correo de Auth el 2026-10-12 se vio que la app **no tiene flujo de
«olvidé mi contraseña»**: no hay `resetPasswordForEmail` en
`src/lib/supabase/actions.ts`, ni enlace en `/login`, ni pantalla para fijar la
contraseña nueva. Quien la olvida solo puede entrar con Google. Hace falta: una
acción que pida el correo, el enlace de recuperación por `/auth/callback` con
`next` hacia una pantalla de contraseña nueva (`updateUser`) y el mismo límite de
un correo por minuto de Supabase (ver el código `rate_limit` de
`auth-messages.ts`). Es una función nueva, con plan antes de implementarla
(`docs/CONDUCTA.md` §4: toca auth). El criterio de aceptación «recuperación
entregada y comprobada» del runbook de correo depende de esto.

**Actualización (2026-10-12):** implementada según el plan aprobado (PR de la
implementación): `/recuperar`, `/restablecer`, enlace en `/login`, cookie de 15
minutos en `/auth/callback` y pruebas. **Falta la validación real**, que depende de
dos pasos del propietario en Supabase: pegar la plantilla «Reset password» en español
(`docs/supabase-plantillas-correo-es.md`) y confirmar que la lista de redirecciones
admite `…/auth/callback?next=…`. Después: pedir recuperación con una cuenta de prueba,
leer el correo (SPF/DKIM/DMARC y texto), abrir el enlace en el mismo navegador, elegir
contraseña, entrar con ella; y repetir con un enlace usado y desde otro navegador.
Sin verificar aún: qué hace Supabase al pedir recuperación con el correo sin confirmar.

### 60. Commercial & Supply Intelligence: lo que queda (2026-11-10)
Rama `ccr-ea66965f-gl40ez`, sin PR ni despliegue. Resumen de lo hecho en `CLAUDE.md`
(último bloque) y detalle en `docs/superpowers/plans/2026-11-09-*`.

**Bloqueado por una decisión o una persona (no por código):**
- **D10 con Talent Intelligence (PR #170):** `representacion_proveedor` debe ser una sola
  tabla compartida, con un tipo común `EvidenceRef` y sin FK entre `ci_necesidad` y
  `staff_requirement`. Sin el acuerdo no se generan las migraciones B y D, y esperan 11d
  (radar de suministros), 11e (perfil de contratista y reclamación) y la persistencia del
  matching.
- **Etiquetado con dos revisores** de los 217 contratos del Valle
  (`scripts/tecnologia-hoja-etiquetado.ts`, guía en `…-ci-02b-guia-etiquetado.md`): sin él no
  hay cifra de precisión (umbral del PRD ≥ 80 %, hipótesis), no se congela la taxonomía y no se
  calibran los pesos del matching.
- **Resend operativo** (§0) para 11f (alertas comerciales con consentimiento propio).
- **Revisión legal** de datos SECOP / datos.gov.co, libre competencia, anticorrupción y
  sanciones **antes de monetizar** (D6, D7); confirmar el plan de Supabase (D11).
- **Encender `CI_COMERCIAL_HABILITADO`** y hacer merge: hoy nada de esto corre en producción.
- **Decisiones D3 y D5:** fuente oficial de integrantes de consorcio (no hay) y alcance del
  producto B. Recomendación vigente: «go reducido» (contratos en ejecución + actividad
  contratada; necesidades solo si el texto nombra un bien).

**Trabajo de código pendiente (cuando se desbloquee):**
- Pantallas 11d, 11e, 11f, 11g y 11h; el job que empareja empresas y objetivos en lote;
  alertas; verificación de empresas y de representantes (quién pasa algo a `verificada`);
  carga de documentos que eleve un dato a `documentado`; límite de tasa contra spam; selector de
  idioma (D13, inglés mínimo); errores por campo junto al control en `/comercial/perfil`.
- CI-09 (necesidades documentadas) depende de pliegos subidos por usuarios: hoy 0 filas.
- Conectar `contratos:base-cambios` al cron `/api/cron/tick` y correrla la primera vez
  (~40.000 filas, `--dry-run` primero): decisión de despliegue aparte.
- El explorador no ordena por afinidad con el perfil (necesita el matching persistido).

**Deuda técnica descubierta:**
- **`upper(trim(tipo_documento)) = 'NIT'`** sigue en la vitrina (`vitrina.ts:178`, el único
  sitio que queda): sin estadísticas, engaña al planificador (estima 83 NIT, hay 8.758). Cambiarlo por
  `tipo_documento = 'NIT'` (0 variantes en 16.506 filas) debería acelerar el filtro de etapa de la vitrina; sin medir ni tocar.
- **`0025` y `0026` sin fila propia** en `drizzle.__drizzle_migrations` (aplicadas a mano);
  `0025` crea además `al_hist_proceso_idx`, cuyo estado en la base viva no se verificó.
- **Base lenta en recorridos de tabla** (≈30 MB/s): otros recorridos sobre `proceso` o
  `contrato` sin índice costarán segundos. Antes de añadir un filtro nuevo, medir con
  `EXPLAIN ANALYZE` (solo lectura).
- Los términos de la taxonomía salen del vocabulario del sector, no de una medición; «servicio
  sobre equipo» (p. ej. «mantenimiento del sistema de bombeo») se infiere como bien (abierto).
- Documentación vieja corregida el 2026-11-10: `CLAUDE.md` §2 listaba `contrato_evento`;
  `docs/CONDUCTA.md` §5 sigue diciendo «110 archivos de prueba» (hay ~209).


### 61. La fuente sirvió `UNSPECIFIED` en el UNSPSC de casi todos los procesos (2026-09 → 2026-11-27)

**Diagnóstico del 2026-12-01. La causa es de la fuente, no de nuestro mapeo.**
`mapProcesoRow` lee el campo correcto (`codigo_principal_de_categoria`) y ningún código
nuestro escribe `UNSPECIFIED`: es el centinela de SECOP cuando no hay código.

**Evidencia** (base viva y Socrata `p6dx-8zbt`, solo lectura):
- Por **fecha de ingesta**, no de publicación, el corte es limpio en los dos extremos: la
  corrida del 2026-09-12 trajo el 98 % con código (y los publicados solo 1–2 días antes, del
  1 al 10 de septiembre, con ~5 % sin código, como siempre); de la corrida del 2026-09-20 a la
  del 2026-11-27, ~100 % `UNSPECIFIED`; desde la del 2026-11-28, ~97 % con código. Ningún
  commit nuestro cae en esas fechas (el `$select` entró el 2026-09-12 y esa corrida salió bien).
- Hoy la fuente ya tiene el código de esos mismos procesos (p. ej. `CO1.REQ.11345595`
  → `V1.81131501`, `CO1.REQ.11231745` → `V1.72121400`) y en todo el conjunto solo ~1 % de lo
  publicado en octubre-noviembre sigue `UNSPECIFIED`. Todas las filas muestran `:created_at`
  = 2026-11-29: el publicador recargó el conjunto entero.
- La corrección **no movió `fecha_de_ultima_publicaci`**, que es nuestro watermark: por eso
  la ingesta incremental nunca volvió a leerlos y la base sigue con el valor viejo.
- Los payloads de `raw_record` están vaciados (buffer), así que no se puede leer el valor
  crudo de la época; la prueba es el corte por fecha de ingesta.

**Consecuencias en la base hoy:**
1. **~5.600 procesos** publicados de septiembre a noviembre con `proceso.unspsc =
   'UNSPECIFIED'` (1.150, 2.572 y 1.921 por mes, medido el 2026-12-01): el motor de filtros (`src/lib/al/matching/`) no los ve por UNSPSC y el
   veredicto delega en `sectorAgua` (`verdict.ts`). `tipo_proyecto` no se afecta (es textual).
2. **238 procesos perdidos**: los que son de agua solo por código (`V1.83101%`, sin palabra
   clave) no pasaron la red de ingesta en esa ventana (medido en Socrata hoy). Ejemplos:
   `CO1.REQ.11240182` («MUESTRAS DE AGUA»).
3. **~2.464 procesos de más**: el segmento 80 (personal y servicios profesionales, ≈0 %
   relevante según ADR-0001) no se pudo excluir porque su código llegaba vacío, así que entró
   todo el que tuviera una palabra clave. Por eso octubre y noviembre muestran 2.579 y 2.247
   procesos en la base contra 1.767 y 1.511 que da hoy la misma red sobre la fuente. Inflan
   vitrina, mapa, conteos y coincidencias.

**Reparación propuesta (sin correr; necesita la confirmación del usuario):**
- `npm run db:ingest -- --source procesos --margin-days 85`: el keyset arranca ~85 días antes
  del watermark (≈2026-09-07) con la maquinaria de siempre. Son ~4.590 filas de la red con
  `fecha_de_ultima_publicaci` posterior; las que cambiaron de hash se re-aterrizan y el
  transform corrige `unspsc`, y entran los 238 perdidos. El watermark no retrocede
  (`maxWatermark`). Correrlo con la base sin carga: el 2026-12-01 una búsqueda por índice
  sobre 238 ids no respondió en 110 s.
- **No arregla el punto 3**: la ingesta solo inserta o actualiza, no borra. Quitar los ~2.464
  del segmento 80 es un borrado sobre la base viva (y tienen hijos en `al_*`): decisión aparte.

**Deuda estructural:** la ingesta incremental no ve correcciones de la fuente que no muevan
`fecha_de_ultima_publicaci`. Una re-lectura periódica (p. ej. semanal con `--margin-days 30`)
la cubriría; sin medir ni decidir.
