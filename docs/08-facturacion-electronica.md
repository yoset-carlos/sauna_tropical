# Facturación electrónica (boletas SUNAT)

El sauna emite **boletas de venta electrónicas (tipo 03)** a través de una API
externa. Este documento explica cómo se acopla al cobro, qué decisiones hay
tomadas y qué falta.

> **Estado: implementado y apagado.** El interruptor
> `FACTURACION_HABILITADO` viene en `false`. Con él apagado, el checkout se
> comporta exactamente igual que antes de existir este módulo.

---

## Cómo encaja en el flujo del dinero

Esto es un añadido al paso 3 de [03-flujo-del-dinero.md](03-flujo-del-dinero.md),
no una sustitución. La boleta interna se sigue emitiendo igual, con su
correlativo `MAX(numero)+1`, y el arqueo de caja sigue leyendo las mismas
columnas.

```
POST /checkout
  │
  ├─ [transacción]  cobra, emite la boleta interna, cierra el ingreso
  │                 └─ marca `boletas.sunat_estado = 'pendiente'`
  ├─ COMMIT ─────── el dinero ya está registrado. Nada de lo que sigue lo toca.
  │
  └─ [fuera]        intenta emitir contra la API (8 s de margen)
                      ├─ bien  → guarda id, número y estado
                      └─ mal   → la boleta se queda en cola

cron cada minuto
  └─ php artisan sunat:emitir
       ├─ emite lo que quedó pendiente
       └─ refresca las que están en SUNAT hasta que hay veredicto
```

**El interruptor del modal de cobro.** El cajero puede desactivar la emisión en
un cobro concreto (`emitir_boleta: false`). Entonces la boleta se marca
`omitido` en vez de quedarse en NULL: así queda **rastro de que fue una
decisión** y no un cobro anterior al módulo, se ve en la pantalla de la boleta,
y un administrador puede emitirla después desde ahí.

> ⚠️ Un cobro sin comprobante queda **fuera del registro fiscal**. El modal lo
> avisa en ámbar en el momento de apagarlo. La decisión de ofrecer el
> interruptor es del responsable, tomada el 2026-08-21.

**Por qué la emisión va fuera de la transacción.** Dentro seguiría abierto el
`FOR UPDATE` sobre `ingresos`, así que la caja esperaría a una API remota; y un
fallo de SUNAT revertiría un cobro que físicamente ya ocurrió. El cobro y la
emisión son dos hechos distintos y se tratan como tales.

---

## Las piezas

| Archivo | Qué hace |
|---|---|
| `api/config/facturacion.php` | URL, credenciales, serie, tiempos. Único sitio con `env()`, y hoy el **respaldo** de lo que se guarde en la base |
| `api/app/Support/Sunat/Ajustes.php` | Funde `facturacion_config` sobre esa configuración |
| `api/app/Http/Controllers/FacturacionConfigController.php` | El apartado de Administración |
| `api/app/Support/Sunat/ClienteApi.php` | El **único** que habla con la API. Cabeceras, timeout, reintentos |
| `api/app/Support/Sunat/ArmadorBoleta.php` | Traduce una boleta del sauna al payload SUNAT |
| `api/app/Support/Sunat/EmisorBoletas.php` | Orquesta: reclama la fila, emite, guarda, concilia |
| `api/app/Support/Sunat/RespuestaApi.php` | Aplana los cuatro modos de fallo a uno |
| `api/app/Support/Sunat/NoEmitible.php` | «Estos datos no dan un comprobante válido» |
| `api/app/Console/Commands/EmitirBoletasSunat.php` | El barrido del cron |
| `frontend/src/components/boletas/ComprobanteSunat.tsx` | Estado, PDF y reintento en pantalla |
| `frontend/src/components/boletas/TicketBoleta.tsx` | El ticket de 80 mm. Lleva la marca `data-ticket` |
| `frontend/src/components/boletas/BoletaModal.tsx` | El ticket en un diálogo, con «Imprimir» |
| `frontend/src/components/boletas/PdfModal.tsx` | El PDF oficial de la API, también en diálogo |
| `frontend/src/components/boletas/estadoSunat.ts` | Cómo se lee cada estado, y los grupos por los que se filtra |
| `frontend/src/pages/admin/FacturacionPage.tsx` | Credenciales, prueba de conexión, interruptor y diagnóstico |

Van en `App\Support` y no en `App\Services` por la regla de la sombra del
legacy: ver `api/app/Support/README.md`.

### Endpoints nuevos

| Ruta | Quién | Para qué |
|---|---|---|
| `GET /boletas/sunat?id=N` | cualquier sesión | Estado del comprobante. Si sigue en vuelo, lo reconsulta |
| `GET /boletas/sunat/listado?inicio=&fin=` | cualquier sesión | El estado de todo un rango, para la tabla del historial |
| `GET /boletas/sunat/pdf?id=N` | cualquier sesión | Descarga el PDF **a través de este backend** |
| `GET /facturacion` | cualquier sesión | Si el módulo está activo y con qué serie. Lo usa el modal de cobro |
| `POST /boletas/sunat/reintentar` | ADMINISTRADOR | Emite una boleta en `error`, `omitido` o `revisar`. En `revisar` **concilia primero** |
| `GET /facturacion/config` | ADMINISTRADOR | La configuración en uso. **Nunca el `api_secret`** |
| `POST /facturacion/config` | ADMINISTRADOR | Guarda. Encender exige prueba correcta |
| `POST /facturacion/probar` | ADMINISTRADOR | `GET /empresa` sin guardar nada |
| `GET /facturacion/diagnostico` | ADMINISTRADOR | Cola local + circuit breaker de SUNAT + uso del plan |

El `api_secret` **nunca** sale del servidor. Por eso el PDF se descarga aquí y
se reenvía, en vez de darle la URL de la API al navegador.

**La descarga del PDF tiene su propio margen** (`FACTURACION_TIMEOUT_PDF`, 30 s)
y no el de la emisión (`FACTURACION_TIMEOUT`, 8 s). Los 8 s existen para que un
cobro no espere a una API remota; un PDF que alguien acaba de pedir no tiene esa
urgencia, y con 8 s **no llegaba**: medido el 2026-08-21, `ticket-80` de 52 KB se
cortaba con `cURL error 28 ... with 630 out of 52747 bytes received` y la
pantalla decía «El PDF todavía no está disponible». La API lo sirve despacio, no
falla — con curl el mismo fichero baja en 1,5 s.

---

## Columnas nuevas en `boletas`

Todas aditivas y todas `NULL` por defecto. Migración
`2026_08_21_100000_boletas_datos_sunat`.

| Columna | Contenido |
|---|---|
| `sunat_id` | id del comprobante en la API. **Su presencia significa «ya emitida»** |
| `sunat_serie`, `sunat_correlativo`, `sunat_numero` | `B001`, `000073`, `B001-000073` |
| `sunat_estado` | ver la tabla de abajo |
| `sunat_mensaje` | el error, o la respuesta de SUNAT |
| `sunat_hash` | hash del CPE |
| `sunat_intentos` | cuántas veces se ha intentado |
| `sunat_ultimo_intento_at`, `sunat_emitida_at` | cuándo |

### Los estados

| Estado | Significa | ¿Reintenta el cron? |
|---|---|---|
| `NULL` | Boleta anterior al módulo, o cobrada con el interruptor apagado | no, **nunca** |
| `pendiente` | En cola | sí |
| `enviando` | Alguien la está emitiendo ahora mismo | no (la reclama quien la puso así) |
| `enviado` | La API la aceptó y la mandó a SUNAT | solo refresca el estado |
| `aceptado` | ✅ SUNAT la aceptó | no |
| `rechazado` | ❌ SUNAT la rechazó. `sunat_mensaje` dice por qué | no, hace falta decidir |
| `error` | No se pudo emitir (datos malos, o intentos agotados) | no, hasta que alguien la reintente |
| `revisar` | **No sabemos si el comprobante existe** | no, y es deliberado |
| `omitido` | El cajero cobró con el interruptor apagado | no; un administrador puede emitirla luego |

> El `NULL` es lo que hace que activar el módulo no dispare 1.665 emisiones
> retroactivas: el barrido solo mira `pendiente` y `error`.

---

## La regla de oro: no emitir dos veces

Un comprobante duplicado ante SUNAT no se borra —hay que anularlo con un
resumen RC—, así que la mitad del diseño existe para evitar el segundo:

1. **Reclamo con UPDATE condicional.** Solo quien consigue pasar la fila a
   `enviando` llama a la API. Si el cron y el checkout coinciden, uno se queda
   fuera. La guarda de verdad es `sunat_id IS NULL`.

2. **Un `POST` no se reintenta NUNCA de forma automática.** Los reintentos
   internos de `ClienteApi` valen solo para `GET`. Esto costó dos comprobantes
   reales: el 2026-08-21 un `POST /boletas` superó los 8 s de margen, el cliente
   HTTP lo repitió, y la API —que sí había recibido el primero— acabó con
   `B001-000076` y `B001-000077`, ambos por S/ 32,50 y separados por un segundo.
   Un `cURL error 28` significa «se agotó la espera», **no** «no llegó».

3. **Solo se reintenta lo que es seguro reintentar.** Un `422` es un error de
   datos: reintentarlo da el mismo error y gasta cuota. Un `5xx` sí, porque la
   transacción de la API revirtió y no creó nada.

4. **El caso incierto no se reintenta a ciegas.** Si la petición salió y se
   perdió la respuesta —un *timeout* de lectura—, el comprobante puede existir.
   Entonces se **concilia**: se listan las boletas de esa fecha en la API y se
   busca una que coincida en importe, documento del cliente y momento de
   creación (±10 min contra el reloj de este servidor, no contra
   `boletas.created_at`, que es hora local de MySQL sin zona). Si aparece, se
   adopta. Si no se puede decidir, la boleta queda en `revisar` y espera a una
   persona.

5. **Reintentar una boleta en `revisar` concilia primero.** El botón de la
   pantalla no reemite: vuelve a buscar el comprobante en la API y solo emite si
   de verdad no existe. Sin esto, el botón que existe para resolver `revisar`
   habría creado el duplicado que `revisar` evitaba.

---

## Cómo se traduce una boleta a un comprobante

`boletas` guarda importes, no líneas. El detalle se reconstruye desde
`ingresos.cantidad_*` + `tarifas` (el acceso), `consumos` (lo de dentro),
`ingresos.penalidad` y el JSON `boletas.detalle_perdidas`.

| Concepto del sauna | Línea SUNAT | Unidad (Cat. 65) |
|---|---|---|
| Acceso, por categoría de tarifa | `ACCESO ADULTOS` × personas | `ZZ` (servicio) |
| Consumo `VENTA` / `ALQUILER` | nombre del producto | `NIU` |
| Consumo `SERVICIO` | nombre del producto | `ZZ` |
| `ingresos.penalidad` | `RECARGO POR PENALIDAD` | `ZZ` |
| `boletas.cargo_perdida` | `REPOSICION: …` | `NIU` |

**Las líneas tienen que sumar exactamente `boletas.total`.** No siempre lo
hacen: el adelanto de la entrada y el descuento bajan el total sin quitar
ninguna línea. La diferencia se declara como **descuento global de catálogo 53
tipo `03`** («no afecta la base imponible»), que es el que corresponde con
régimen NRUS, donde todo va a inafectas.

> **Medido** sobre las 1.612 boletas no anuladas de la base (agosto 2026): 1.604
> producen un payload que declara exactamente el importe cobrado, 0 descuadran,
> y 8 no son emitibles por motivos legítimos (5 con total cero, 3 sin ninguna
> línea). De las 60 boletas más recientes, ninguna necesita el descuento global:
> el mecanismo es para los casos raros, no para la operación normal.

### Lo que NO se manda

- **`tip_afe_igv`.** El emisor está en NRUS y la API pone `30` (inafecto) y
  `tipo_operacion 0113` según el régimen. Mandarlo desde aquí congelaría en el
  código del sauna una decisión tributaria que puede cambiar sin tocarlo.
- **`pagos[]`.** El reparto entre efectivo y Yape es lo que sostiene el arqueo
  de **este** sistema; duplicarlo en la API crearía una segunda versión de la
  verdad sin nadie que las concilie.

### El cliente

`boletas.cliente_dni` es un `varchar(20)` sin validar. Se clasifica por
longitud: 8 dígitos → DNI (`tipo_doc 1`), 11 con prefijo 10/15/17/20 → RUC
(`tipo_doc 6`), cualquier otra cosa → consumidor final (`tipo_doc 0`,
`CLIENTES VARIOS`).

> ⚠️ **Por encima de S/ 700 SUNAT exige documento.** Una boleta así sin DNI no
> se emite: queda en `error` con un mensaje que dice qué hacer. En los datos
> históricos **ninguna** boleta supera los S/ 700, así que es un caso raro, no
> uno cotidiano.

---

## Puesta en marcha

### En el servidor

```bash
# 1. Columnas nuevas
php artisan migrate --force

# 2. Comprobar contra qué emisor se va a emitir ANTES de encender nada
curl -H "X-Api-Key: $K" -H "X-Api-Secret: $S" https://api.adminsaunatropical.com/api/v1/empresa
#   → `ruc` debe ser el del sauna y `entorno` debe ser `production`

# 3. Encender
#   FACTURACION_HABILITADO=true en api/.env

# 4. El barrido, en cPanel → Cron jobs, cada minuto
* * * * * cd ~/public_html/api && php artisan sunat:emitir >> storage/logs/sunat.log 2>&1
```

### Verificar

```bash
php artisan test --testsuite=Feature --filter=FacturacionElectronicaTest   # 16 casos
php artisan sunat:emitir --limite=1
```

> **El snapshot del harness A/B ya lleva estas columnas.** `tools/contract/snapshot.sql`
> termina con el `ALTER TABLE` de esta migración, añadido a mano al final del
> volcado. Sin él, `ab.php` restauraba una `boletas` anterior a la migración y
> **el checkout respondía 500** (`Unknown column 'sunat_estado'`) en cuanto
> `FACTURACION_HABILITADO` estaba en `true`, porque `encolar()` nombra esa
> columna dentro de la transacción del cobro. Se descubrió el 2026-08-21 con
> ocho casos de checkout en rojo.
>
> Cuando se regenere el snapshot con `php tools/contract/snapshot.php --crear`,
> **hay que volver a añadir ese bloque** o partir de una `sauna_tropical` ya
> migrada, que es lo que hoy ocurre.
>
> **La corrida A/B se hace con el módulo apagado**, y no por prudencia: en el
> lado A está el legacy, que no tiene facturación electrónica. Con el módulo
> encendido, B escribiría `sunat_estado` donde A deja NULL y el harness marcaría
> «efectos en BD» en cada checkout por construcción. No hay nada contra lo que
> comparar; la emisión se prueba con `FacturacionElectronicaTest` y contra la
> API de pruebas.

---

## El ticket ya no abre pestañas

Al cobrar, el ticket aparece **en un diálogo dentro de la aplicación**, no en una
pestaña nueva. `window.open` en una caja es mal negocio: el navegador puede
bloquear la ventana emergente, quedan pestañas huérfanas, y el cajero pierde el
foco justo cuando tiene que atender al siguiente cliente. Se cambió en los
cuatro sitios que lo hacían —el cobro, el ajuste de venta (al guardar y con
«Imprimir ahora») y el detalle del historial—.

La ruta `/boleta/:id` sigue existiendo para enlaces guardados, pero **ya nada la
abre sola**. El PDF oficial que genera la API tampoco: se descarga por nuestro
backend, se convierte en `blob:` y se enseña en otro diálogo con el visor del
navegador dentro, que ya trae zoom, descarga e impresión.

**En el ticket, el comprobante se ve.** El tipo de documento y su número van
centrados y recuadrados —`BOLETA DE VENTA ELECTRÓNICA` / `B001-000078`—, con el
correlativo interno debajo en pequeño, y el pie lleva la leyenda que SUNAT exige
(«representación impresa… consúltela en www.sunat.gob.pe»). Antes el número era
una línea de 11 px perdida entre la fecha y el cliente.

El estado del comprobante va **encima** del ticket, no debajo: en un diálogo del
ancho de un ticket, lo de abajo queda fuera de pantalla, y saber si la boleta
llegó a SUNAT no puede exigir desplazarse.

**Imprimir solo el ticket** es lo delicado: el papel no puede llevar el menú
lateral ni el velo del diálogo. El bloque `@media print` de `index.css` esconde
todo con `visibility: hidden` y devuelve a `visible` únicamente lo que cuelga de
`[data-ticket]`. Se hace con `visibility` y no con `display` a propósito:
ocultar por `display` a los ANTECESORES del ticket lo quitaría también a él,
porque un descendiente no puede «des-ocultarse». Después el ticket sale del
flujo con `position: fixed`, o dejaría en la primera página el hueco en blanco
de todo lo invisible.

---

## Dónde se configura: Administración → Facturación electrónica

`/admin/facturacion`, solo ADMINISTRADOR. Nació porque poner unas credenciales
era un despliegue por SSH, y porque **ninguna pantalla decía contra qué emisor se
estaba emitiendo**.

### La base manda, el `.env` respalda

`facturacion_config` es una fila única. Cada columna vacía significa «lo que diga
el `.env`», así que la migración no cambió el comportamiento de nadie hasta que
alguien guardó algo, y vaciar la fila devuelve el sistema al entorno sin
reiniciar. Lo funde `Ajustes::aplicar()`, que sobreescribe el repositorio de
configuración de una vez: **las diecisiete lecturas de `config('facturacion.*')`
repartidas por el emisor siguen intactas**, que era la idea.

Se dispara **al resolver `ClienteApi` o `EmisorBoletas`** del contenedor
(`AppServiceProvider::register()`), no en el arranque. Una consulta por petición
se pagaría también en `GET /timers/*`, que el frontend llama en bucle.

`GET /facturacion/config` devuelve además el **origen** de cada valor (`base` o
`env`): sin eso, quien ve una URL en pantalla no sabe si es la que guardó o la
que sigue viniendo del servidor.

### El RUC del emisor: una sola fuente

`configuracion.EMPRESA_RUC` es **el único sitio** donde vive el RUC del sauna, y
vale `10480425109`. Lo sirve `GET /empresa` (sesión, sin rol) y lo leen tanto el
ticket como la comparación del panel.

Hasta el 2026-08-21 había **tres a la vez y ninguno mandaba**: `TicketBoleta.tsx`
lo llevaba escrito a mano (`10480425109`), `configuracion` decía `20123456789`, y
el emisor de la API decía `20161515648`. El ticket imprimía uno, el panel
comparaba con otro y se emitía con un tercero.

El ticket **no lleva valor de reserva**: si no se conoce el RUC, la línea no se
imprime. Un hueco es un defecto visible; un número inventado en un comprobante es
un problema tributario. Se precarga al pasar el ratón por «Cuentas activas» y por
«Ventas y comprobantes», y se cachea para toda la sesión (`useEmpresa`).

> El nombre, la dirección y el teléfono **siguen escritos a mano** en
> `TicketBoleta.tsx`, porque las filas de `configuracion` que les corresponden
> son valores de ejemplo (`Sauna Tropical`, `Av. Principal 123`, `987654321`) y
> no lo que el ticket imprime de verdad. Unificarlas exige poner los valores
> buenos en la tabla primero.

### El secreto

Se guarda cifrado con `Crypt` (APP_KEY) y **no se devuelve nunca**, tampoco al
panel que lo escribió: la respuesta lleva `tiene_secreto: true` y nada más. El
campo del formulario llega vacío y **vacío significa «no lo cambies»**; borrarlo
por omisión dejaría la caja sin emitir al primer despiste.

Si cambia la `APP_KEY`, el secreto guardado deja de poder descifrarse: se cae al
del `.env` y el panel lo dice (`secreto_ilegible`). La API tampoco lo puede
devolver —lo guarda como hash y solo lo enseña al crearlo o regenerarlo,
ver `23-Credenciales.md`—, así que perderlo obliga a regenerar credenciales.

### Encender la emisión exige una prueba correcta

Y comprobada **en el servidor**, no un booleano que manda el navegador:
`POST /facturacion/config` con `habilitado: true` vuelve a llamar a
`GET /empresa` con las credenciales que se están guardando.

| Situación | Respuesta |
|---|---|
| La API no responde o las credenciales fallan | **422**, no se guarda nada |
| Responde, pero `entorno != production` o el RUC no es el de la empresa | **409** con el motivo; hace falta `confirmar: true` |
| Todo correcto | 200, y se anota en `probado_*` |

Apagar no exige nada: parar siempre puede hacerse.

> El caso del 409 no es teórico: es exactamente el estado de hoy. El emisor
> configurado es `20161515648 — MNY Systems` en `beta`.

### Lo que la API devuelve de verdad, no lo que documenta

`GET /suscripcion/uso` **no** responde
`{documentos_usados, limite_mensual, porcentaje, resetea_en}` como dice
`01-Configuracion.md`. Lo medido el 2026-08-21 es
`{plan: {slug,…}, usage: {documents_month: {current, limit, unlimited}, …}}`.
`FacturacionConfigController::normalizarPlan()` admite las dos formas.

Y `GET /sunat/estado` cuelga su carga de `sunat`, no de `datos`, que es por lo
que `ClienteApi::interpretar()` cae al resto del sobre cuando no hay `datos`.

---

## Dónde se ven las boletas electrónicas

En **Ventas y comprobantes** (`/ingresos/historial`), que ya era la pantalla
donde se busca una venta. No se hizo una pantalla aparte: habría duplicado el
listado, el buscador y el rango de fechas para responder a una pregunta que se
hace *sobre* el historial, no al lado.

- **Columna SUNAT** con el estado y el número (`B001-000078`). Las boletas
  anteriores al módulo salen con un guion, no con un badge gris: son 1.665 y
  pintarlas todas sería ruido.
- **Filtros** por Emitidas / En cola / Con problema / Sin comprobante, con el
  contador de cada uno. Los contadores se calculan sobre el rango entero y no
  sobre lo filtrado: un «Con problema (0)» que lo fuera solo porque el buscador
  está puesto escondería justo lo que hay que mirar.
- **Botón de impresora en cada fila**, que abre el mismo `BoletaModal` del
  cobro. Dentro está el ticket de 80 mm, el estado, el PDF oficial y —para
  administradores— el reintento. Antes eso estaba a tres clics: ver detalle →
  imprimir ticket → comprobante PDF.

El estado NO viaja dentro de `/reportes/detalle-movimientos`, que sería lo
natural, sino por `GET /boletas/sunat/listado`. La razón es el harness: esa ruta
está en `manifest.php` y nombrar ahí las columnas `sunat_*` ataría el contrato
legacy a la migración. Son dos consultas independientes que la pantalla cruza
por `id`; si la segunda falla, la tabla funciona como antes de existir el módulo.

`sunatListado` responde `disponible: false` —en vez de reventar— contra una base
sin migrar, y entonces la pantalla no pinta ni la columna ni los filtros.

---

## Qué se comprobó de verdad (2026-08-21)

| Prueba | Resultado |
|---|---|
| `ArmadorBoleta` sobre las **1.612 boletas no anuladas** de la base | 1.604 declaran el importe exacto, **0 descuadran**, 8 no emitibles por motivo legítimo |
| Emisión real contra el emisor de pruebas | `B001-000073` (S/ 14) y `B001-000074` (S/ 3, con descuento global) — totales exactos, `inafectas` y `total_impuestos: 0` como corresponde a NRUS |
| Descarga del PDF `ticket-80` | 52 KB, `%PDF-1.7` |
| **Cobro completo por HTTP** con el módulo encendido | `POST /checkout` → `B001-000075`, **1,5 s** de principio a fin |
| `GET /boletas/sunat` sin token | 401 |
| `POST /boletas/sunat/reintentar` como RECEPCIONISTA | 403 |
| Reintentar una boleta ya emitida | refresca el estado, **no crea un segundo comprobante** |
| `php artisan test --testsuite=Feature` | 64 casos, 16 de ellos de facturación |
| `php ab.php --all` con el módulo apagado | **304/304 OK · 0 con diferencias** |
| Cobro con el interruptor apagado (`emitir_boleta: false`) | boleta marcada `omitido`, **ninguna petición a la API** |
| El cron sobre una boleta `omitido` | no la toca |
| Reintento de administrador sobre `revisar` | **concilió** y adoptó el comprobante existente, sin crear otro |
| Ticket en diálogo desde el historial | abre sin pestaña nueva; `Escape` vuelve al detalle |
| Simulación de impresión con la aplicación detrás | en el papel queda **solo** el ticket, a 80 mm y anclado arriba a la izquierda |
| PDF oficial en diálogo | se abre dentro de la aplicación, con QR y el visor del navegador; `Escape` cierra |

---

## Pendientes conocidos

1. **El emisor configurado hoy no es el sauna.** El tenant de la API es
   `20161515648 — MNY Systems`, en entorno `beta` y régimen NRUS, mientras que
   el RUC del sauna es `10480425109`. Los comprobantes emitidos así **no tienen
   validez fiscal**: sirven para probar. Antes de producción hay que registrar
   el RUC del sauna con su certificado digital y su clave SOL.

   Desde el 2026-08-21 esto **se ve** en `/admin/facturacion` y encender la
   emisión con ese emisor exige confirmarlo a mano.

2. **La cola de la API no está procesando.** Todas las boletas de ese tenant
   posteriores al 2026-08-19 15:00 se quedan en `enviado` y no llegan a
   `aceptado`; las anteriores sí llegaban. Es un problema del servidor de
   facturación —su worker o su cron—, no de esta integración. Mientras siga así,
   las boletas se crean y se firman pero **no llegan a SUNAT**.

3. **Anular una boleta no la anula ante SUNAT.** `POST /boletas/anular` marca
   la fila local y ya. Una boleta electrónica aceptada solo se revierte con una
   **nota de crédito** o un resumen de anulación, y eso no está implementado.
   Hoy queda una incoherencia: anulada aquí, viva ante SUNAT.

4. **Corregir una boleta emitida tampoco se propaga.** `cambiar-monto`,
   `cambiar-metodo` e `items/update` reescriben la boleta local sin tocar el
   comprobante. Cambiar el importe de una boleta ya aceptada exige nota de
   crédito.

5. **Sin resumen diario.** Cada boleta se envía individualmente. Con el volumen
   actual (unas 10 al día) sobra; si crece mucho, `POST /resumenes` agrupa las
   del día.

6. **La fecha de emisión es la del cobro.** Es lo correcto, pero una boleta que
   se quede atascada varios días puede ser rechazada por extemporánea y habrá
   que decidirla a mano.
