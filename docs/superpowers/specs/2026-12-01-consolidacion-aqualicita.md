# SPEC — Consolidación de AquaLicita (diciembre de 2026)

**Estado:** propuesta para aprobación. Sin código. **Fecha:** 2026-12-01.
**Base:** `docs/auditoria/2026-12-01-{estado-real,pruebas,backlog}.md` sobre `4b295c0`, que es lo
que sirve producción.

## 1. Problema

AquaLicita tiene más código integrado que funcionalidad confiable en producción. La auditoría no
encontró fallos de build, de pruebas ni de aislamiento entre cuentas en el código revisado, pero sí:

1. **Confianza en los datos de la portada:** el destacado de agua potable es un contrato de aseo y
   el marketplace pinta una piscina y una fumigación como acueducto (H-01).
2. **Un fallo de seguridad pequeño y concreto** en el destino tras iniciar sesión (H-02) y cabeceras
   de endurecimiento ausentes (H-04, H-05).
3. **Trabajo terminado que no llega:** seis PR con correcciones verificadas siguen abiertos (H-03).
4. **Líneas nuevas sin criterio de activación:** Commercial y Talent son librerías probadas pero
   desconectadas, y no hay una prueba que diga cuándo pueden encenderse (H-08).

## 2. Objetivo

Un candidato estable a lanzamiento en Colombia donde todo lo que se ve en la portada y el
marketplace sea un proceso de agua y saneamiento verificable, sin vulnerabilidades conocidas en
auth, con la documentación igual al código, y con un criterio escrito para encender cada línea nueva.

**Fuera de alcance:** rediseñar el hero, gemelos digitales, el producto séptico, expansión
internacional, marketplace transaccional, nuevas dependencias, cambiar `--bg`/`--accent`, y
cualquier cosa de Biosfera.

## 3. Requisitos

### R1 — Lo destacado es de agua (H-01)
- R1.1 Los destacados del hero y el orden por defecto del marketplace solo consideran procesos con
  `tipo_proyecto_confianza` suficiente y sin señales de servicios generales.
- R1.2 La exclusión vive junto al clasificador (`src/lib/classify/`), versionada, con pruebas; no
  se escribe una lista suelta en un componente. Si cambia la clasificación persistida, sube
  `CLASIFICADOR_TIPO_VERSION` y se recomputa con `npm run db:tipo-proyecto --todas` (decisión aparte).
- R1.3 Antes de integrar: medir en la base viva, en solo lectura, cuántos abiertos por familia
  cambian, y escribirlo en el PR.
- **Aceptación:** `CO1.REQ.11423768` y los dos casos del marketplace no salen como destacados ni en
  la primera página por defecto; la vitrina sigue contando con `condicionAbierto()`.

### R2 — Destinos internos seguros (H-02)
- R2.1 Una única función de ruta interna (`rutaInterna` de `src/lib/mis-procesos/retorno.ts`,
  movida a un módulo común) para `actions.ts`, `auth/callback` y `dev/sesion`.
- **Aceptación:** pruebas con `//x`, `/\x`, `/\/x`, `\t/x`, `/%5Cx` → `/`; `/licitaciones?q=a#b`
  intacto.

### R3 — Endurecimiento (H-04, H-05, H-12, H-13)
- R3.1 Cabeceras básicas en `next.config.js`; CSP primero en `Report-Only`.
- R3.2 Comparación del `CRON_SECRET` en tiempo constante.
- R3.3 Acciones del propietario en Supabase: protección de contraseñas filtradas; decidir sobre
  `pgstattuple`.
- **Aceptación:** `curl -I` muestra las cabeceras; recorrido Playwright sin errores; pruebas de cron
  siguen en verde.

### R4 — Integrar lo terminado (H-03, H-10, H-11)
- R4.1 Decisión explícita para cada PR abierto; los de corrección (#179, #181, #180) primero.
- R4.2 CLAUDE.md, runbook y CONDUCTA reflejan el código (ISR 72 h, `/comercial` pública, alertas).
- **Aceptación:** los cinco checks de CI en verde en cada merge; documentación sin las diferencias
  de `estado-real.md` §5.

### R5 — Estado operativo comprobado (H-06, H-14)
- R5.1 Lectura en Vercel de crons, existencia (no valor) de `ALERT_EMAILS_ENABLED`, logs del último
  `tick`; lectura en Supabase de la última fila `ok` de `sync_log` (frescura).
- **Aceptación:** una tabla con fecha y hora de Colombia: última ingesta correcta, estado de alertas,
  duración del último `tick`.

### R6 — Recorridos con cuenta reproducibles (H-09)
- R6.1 El entorno local arranca en contenedores sin root.
- R6.2 `local:recorrido` cubre: anónimo, cuenta con perfil, cuenta sin perfil; la cuenta A no lee
  ni modifica guardados, filtros, perfil de oferente ni empresa de la B (respuesta 404/401, no 200).
- **Aceptación:** el recorrido corre en CI o con un comando documentado y deja capturas.

### R7 — Criterios de activación de las líneas nuevas (H-08)
Ninguna bandera se enciende sin cumplir, por escrito:

| Línea | Criterio mínimo |
|---|---|
| Commercial (explorador, ficha de contrato) | Precisión de la taxonomía ≥ 80 % en la muestra de dos revisores (§60); P95 de `/comercial/explorar` < 2 s en producción; recorrido con bandera apagada (404) y encendida (local) en verde |
| Perfil de empresa | R6.2 incluye `ci_empresa*`; texto de consentimiento revisado; revisión legal D6/D7 |
| Matching comercial | Conectado a una ruta con la salida en tres partes (afinidad, evidencia A–D, demanda) y la leyenda «inferida» visible; nunca una probabilidad |
| Cambios de contrato | `--dry-run` sobre la base viva medido; luego conexión a `tick` con su propio presupuesto de tiempo |
| Talent | Tabla y D10 acordados; extracción contrastada con pliegos reales; en la ficha solo con cita literal y etiqueta «exigencia del pliego, no vacante» |

Para la ficha: la elegibilidad personalizada no vuelve a la ruta principal sin una decisión nueva del
usuario (se retiró el 2026-10-06); el diagnóstico sigue separado de las compuertas.

## 4. Riesgos

| Riesgo | Mitigación |
|---|---|
| R1 reduce demasiado el inventario visible | Medir antes (R1.3); umbral ajustable; nunca filtrar el total de la vitrina |
| CSP rompe Three.js, analítica o Supabase | `Report-Only` una semana antes de aplicarla |
| Integrar PR viejos reintroduce conflictos | Rebasar uno a uno sobre `main`, con CI completa |
| Leer producción expone secretos | Solo nombres de variables, nunca valores; SQL solo `SELECT` |

## 5. Decisiones pedidas al usuario

1. ¿`/marketplace` se queda con `noindex` ahora que es la entrada principal? (H-07)
2. ¿Se aprueba el orden del plan, con R1 y R2 antes que cualquier trabajo de Commercial/Talent?
3. ¿Se autoriza la lectura de producción de R5 (Vercel: crons, nombres de variables, logs; Supabase:
   `SELECT` de `sync_log`)?
4. Para cada PR abierto de la lista de H-03: integrar, rebasar o cerrar.
