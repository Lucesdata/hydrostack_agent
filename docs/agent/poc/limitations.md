# AG-01 · Limitaciones y bloqueos

## Bloqueos (impiden pasar de la PoC)

| Bloqueo | Efecto | Qué lo resuelve |
|---|---|---|
| Portal de SECOP II con **403** (Azure Application Gateway) desde el servidor, también para `RetrieveFile` | Sin pliego: ningún requisito, ningún veredicto distinto de `INSUFFICIENT_INFORMATION` | Carga manual del pliego por un operador o por la empresa (`uploadPliego()` ya existe), o un canal oficial autorizado |
| Inventario abierto de archivos (`dmgg-8hin`) cargado hasta el 2026-11-26 | El proceso (publicado el 27) aún no aparece | Esperar la carga; es inventario, no descarga |
| Identidad fuera de SECOP sin confirmar | Las diez quedan en E2 | Consulta de RUES por un canal autorizado; o identidad aportada por la empresa al activarse |
| Sin canales ni permisos | Los borradores no se pueden enviar | Revisión jurídica, permisos por canal, cuenta de WhatsApp Business, remitente y página de baja |

## Limitaciones de método

- **Universo sesgado a SECOP II.** No se consultó SECOP I ni la base de AquaLicita (no se ejecutó SQL
  contra la base viva). Contratos antiguos o de régimen especial que no estén en `jbjy-vk9h` no cuentan.
- **Filtro textual.** «Agua» se detectó por palabras en el objeto; puede dejar fuera interventorías
  con objetos genéricos y meter algunas tangenciales.
- **Consorcios excluidos.** Muchas interventorías PTAP grandes se adjudicaron a consorcios
  (p. ej. `CONSORCIO INTER PTAP GI`, 952 M). Su experiencia no se atribuye a nadie.
- **Contratado no es ejecutado.** Los valores son los del contrato; estados como «Suspendido» o
  «Modificado» son administrativos. No se leyó ninguna certificación ni acta.
- **Pesos sin calibrar** (SPEC §8.1). Un cambio de pesos cambia el top 10 (ver INGOSER en
  `evaluations.md`).
- **NIT mal formados en la fuente** (10 dígitos). Ninguno de los diez está afectado, pero dos NIT del
  universo inicial sí (`9002204058`, `8290024128`).
- **Directorios de terceros** (EMIS, ConnectAmericas): usados solo como indicio. Sus cifras
  (ventas, empleados) no se usaron.
- **Hora de cierre** sin zona en la fuente; se asume Colombia y se marca por verificar.

## Lo que no se hizo, a propósito

- No se envió ningún mensaje ni se recogió ningún correo o teléfono.
- No se creó ninguna cuenta ni se escribió en ninguna base.
- No se leyeron ni guardaron datos de representantes legales ni de personas naturales; las consultas
  usaron `$select` con columnas explícitas.
- No se usó Gemini ni ningún otro modelo sobre documentos.

## Revisión humana

Nada fue revisado por una persona todavía. Pendiente: el ranking, las tres evaluaciones y los
borradores.
