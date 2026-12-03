# Piloto de correo del agente

**Estado (2026-12-01):** código listo y probado; **nada enviado**. Faltan tres pasos de configuración
que solo puede hacer el propietario (§1). Sin migraciones ni cambios en la web.

Flujo pedido por el propietario: el agente escribe a la empresa por un proceso en el que puede
participar; si responde, se le ofrece evaluar el pliego, decirle qué le falta y quién suele ganar
procesos parecidos. Todo es gratuito: el agente está en etapa de entrenamiento, y así lo dicen todos
los mensajes.

## 1. Lo que falta configurar (propietario)

| # | Paso | Por qué | Cómo comprobarlo |
|---|---|---|---|
| 1 | **Crear el buzón `agente@aqualicita.com`** — *DNS hecho el 2026-12-01: MX `mx1/mx2.improvmx.com` (10/20) y TXT `v=spf1 include:spf.improvmx.com ~all` en la raíz (Vercel, ids `rec_e7396808…`, `rec_60fc252f…`, `rec_2fc01122…`). Cuenta de ImprovMX creada (plan gratuito), alias `agente` → Gmail del propietario; «Forwarding» activo y prueba de entrega correcta el 2026-12-01.* **Hecho.** | `aqualicita.com` **no tiene registro MX** (comprobado el 2026-12-01): hoy las respuestas de las empresas se perderían. La raíz quedó libre para correo humano a propósito (runbook de correo, «Decisión 0») | Enviar un correo de prueba desde Gmail a `agente@` y verlo llegar |
| 2 | ~~Verificar `aqualicita.com` en Resend~~ → **se envía desde `agente@novedades.aqualicita.com`** | El plan gratuito de Resend no admite un cuarto dominio (comprobado el 2026-12-01). `novedades.` ya está verificado; las respuestas van a `agente@aqualicita.com` (Reply-To). Riesgo asumido: una queja de spam afecta a la reputación de `novedades.` | Nada que configurar: es el remitente por defecto del código |
| 3 | **Crear una clave de Resend solo de envío** para `novedades.aqualicita.com` y guardarla en tu `.env.local` como `AGENTE_RESEND_KEY` | El agente usa clave y remitente propios: una queja de spam aquí no debe afectar a los correos de alta | `AGENTE_RESEND_KEY` presente en `.env.local` (nunca en git) |

Recomendado antes del primer envío: una revisión jurídica breve (Ley 1581: un correo como
`nombre.apellido@empresa` es un dato personal; el envío comercial debe identificar al remitente y
ofrecer la baja, que ya está en el texto).

**Cupo:** Resend Free son 100 correos al día **sumando todo** lo de la cuenta (altas, alertas y,
si se activa la recepción en Resend, también los recibidos). El piloto envía pocos y a mano.

**Prueba de punta a punta (2026-12-01):** `--prueba` enviado desde la Mac del operador con
`AGENTE_RESEND_KEY` → llegó a Recibidos (no spam) como «AquaLicita Agente
<agente@novedades.aqualicita.com>»; la respuesta «me interesa» fue a `agente@aqualicita.com` y
ImprovMX la entregó en la bandeja del propietario (unos minutos de retraso en el índice de Gmail).

## 2. De dónde salen los datos

Todo de datos abiertos de SECOP II (datos.gov.co), siempre con columnas explícitas:

| Dato | Conjunto | Nota |
|---|---|---|
| Proceso, cierre con hora, estado | `p6dx-8zbt` | Se relee al enviar |
| Correo de la empresa | `qmzu-gj57` (Proveedores Registrados) | Solo `correo` de la empresa. **No** se leen `correo_representante_legal`, `telefono_representante_legal` ni el documento del representante |
| Contratos que justifican el mensaje | `jbjy-vk9h` | Interventorías registradas como «prestación de servicios» también cuentan si el objeto empieza por «Interventoría» |
| Quién suele ganar | `jbjy-vk9h` | Procesos distintos ganados desde 2022, solo NIT |

Las direcciones de correo **no se guardan en git**: viven en `.local/agente/` (ignorado).

## 3. Uso

```bash
# 1) Borradores del primer correo (solo lectura de SECOP)
npm run agente:correo -- preparar --proceso CO1.REQ.11443426 --nits 800176931,800190821,830515396

# 2) Leer .local/agente/borradores/<proceso>__<nit>__inicial.txt y, si está bien, aprobar ese texto exacto
AQ_AGENT_EMAIL_ENABLED=1 npm run agente:correo -- enviar --borrador <archivo.json> --aprobar <hash>

# 3) Cuando una empresa responda con interés
npm run agente:correo -- responder --proceso CO1.REQ.11443426 --nit 800190821 --clave "PTAP|PLANTA DE TRATAMIENTO DE AGUA POTABLE"
AQ_AGENT_EMAIL_ENABLED=1 npm run agente:correo -- enviar --borrador <archivo.json> --aprobar <hash>

# Prueba: el mismo mensaje, pero a tu correo y con «[PRUEBA]» en el asunto
npm run agente:correo -- preparar --proceso CO1.REQ.11443426 --nits 800190821 --prueba tu@correo.com

# Recordatorio único a quien no respondió (≥ 3 días después del primer correo real)
npm run agente:correo -- recordar --proceso CO1.REQ.11443426 --nits 800176931,800190821
AQ_AGENT_EMAIL_ENABLED=1 npm run agente:correo -- enviar --borrador <archivo.json> --aprobar <hash>

# Si alguien responde BAJA
npm run agente:correo -- baja --correo <dirección>

npm run agente:correo -- estado
```

El pliego: lo descargas tú desde SECOP II (o la empresa lo adjunta) y lo subes en la sección
«Pliego» de la ficha del proceso en AquaLicita, que ya extrae requisitos, presupuesto y causales.
El informe personalizado «qué le falta» (tercer mensaje) es el siguiente paso de desarrollo.

**Desde una sesión de Claude en la nube** (entorno `hydrostack_agent`): la clave está guardada como
*network secret* para `api.resend.com` y el proxy la inyecta. Node no usa el proxy por defecto:

```bash
NODE_USE_ENV_PROXY=1 AGENTE_RESEND_KEY=re_proxy_injected AQ_AGENT_EMAIL_ENABLED=1 \
  npm run agente:correo -- enviar --borrador <archivo.json> --aprobar <hash>
```

El registro de envíos y de bajas vive en `.local/agente/` **de la máquina que envía**: no mezclar
envíos desde la Mac y desde la nube para el mismo proceso sin copiar antes `envios.jsonl` y `bajas.txt`.

## 4. Qué impide un envío (todo probado en `src/__tests__/agent/email.test.ts`)

- Falta `AQ_AGENT_EMAIL_ENABLED=1`.
- El hash aprobado no es el del texto actual. `enviar` **vuelve a leer SECOP y reconstruye el
  mensaje**: si cambió la fecha, el estado, el correo o los contratos citados, hay que volver a aprobar.
- El proceso ya no está «Abierto» o cierra en menos de 48 horas (hora de Colombia).
- El destinatario se dio de baja.
- Ya se envió ese mensaje (idempotencia, también en Resend con `idempotencyKey`), o un envío
  anterior quedó **ambiguo** (red caída): se reconcilia en el panel de Resend antes de repetir.
- El correo puede identificar a una persona (`nombre.apellido@`, Gmail, Hotmail…): exige
  `--personal-revisado`.
- La razón social del registro no coincide con la de los contratos citados (posible cambio de nombre):
  exige `--identidad-revisada`.
- Recordatorio: no consta el primer correo real a esa empresa, pasaron menos de 3 días, o ya se le
  envió el recordatorio de ese proceso (uno solo). Que la empresa no haya respondido lo comprueba
  el operador en el buzón antes de prepararlo.

## 5. Estado de las diez candidatas (2026-12-01)

| NIT | Empresa | Correo en SECOP | Se puede preparar |
|---|---|---|---|
| 800176931 | MANOV INGENIERIA SAS | genérico, dominio propio | Sí |
| 800190821 | CONCEP S.A.S. | genérico, dominio propio | Sí |
| 830515396 | Proyectos Urbanos y Construcciones del Caribe | genérico, dominio propio | Sí |
| 900596808 | M&M | genérico, dominio propio | Sí |
| 800193121 | Inversiones y Obras Jemmfa | Gmail | Con `--personal-revisado` |
| 900113028 | INGEBIOSOC S.A.S BIC | genérico, dominio propio | Sí |
| 830091774 | H2O Consulting SAS | puede ser personal | Con `--personal-revisado` |
| 890104625 | ECOVIAS SAS | genérico, dominio propio | Sí |
| 800113604 | Ingenieros & Arquitectos Constructores | **no válido** | No |
| 901383717 | **VECTRA CIVIL S.A.S** (antes GNG Servicios de Ingeniería) | genérico | Con `--identidad-revisada` |

## 6. Límites del piloto

- Registro de envíos y bajas en archivos locales (`.local/agente/`): un solo operador, una sola
  máquina. Pasa a la base en AG-02.
- Las respuestas se leen a mano en el buzón `agente@`. Leerlas automáticamente es otra fase.
- El comando de envío no se ejecutó en este entorno: no hay clave de Resend aquí y el envío necesita
  tu aprobación. Las pruebas unitarias cubren cada bloqueo.
