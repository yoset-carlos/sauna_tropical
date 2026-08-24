# Deuda y pendientes

Inventario de lo que falta, ordenado por impacto real. Cada entrada dice si está
**verificado** (se reprodujo) o **leído** (visto en el código, no reproducido).

El detalle completo de cada landmine, con su reproducción exacta, está en
`api/tools/contract/HALLAZGOS.md`.

---

## Ya corregido (divergencias deliberadas del legacy)

Estas cosas **ya no se comportan como el sistema viejo**, a propósito. Cada una
está declarada como desviación aprobada en el harness, con justificación escrita.

| Qué | Dónde |
|---|---|
| El Yape deja de contar como efectivo esperado en el arqueo | `SesionCajaController` |
| El arqueo se congela al cerrar; anular una boleta después ya no reescribe el pasado | `SesionCajaController` |
| El recuento de caja se graba una vez y no se puede revisar | `/caja/contar` |
| Reabrir el recuento exige ADMINISTRADOR | `/caja/reabrir-conteo` |
| Editar boletas de una caja cerrada exige ADMINISTRADOR | `BoletasController` |
| El vuelto deja de contarse como cobrado en el ingreso | `processCheckout` |
| `/setup/fix-schema` exige ADMINISTRADOR | `routes/api.php` |
| **[D-17]** Editar items escribe TODAS las columnas `cantidad_*`, no cinco fijas | `updateAjusteItems` |
| **[D-14]** Editar la boleta pasa la solicitud de APROBADA a COMPLETADA | `markSolicitudAsCompleted` |
| Secreto JWT rotado a 64 bytes; `php-jwt` actualizado a v7 | `.env` × 3, `composer.json` |
| **[D-15]** Fichaje por PIN RETIRADO: login-pin, asistencia, modal y página | varios |
| **[D-12]** Tarjeta, Plin y transferencia RETIRADOS: se rechazan con 422 | `BoletasController` |
| **[D-18]** El detalle de boleta exige sesión: 965 DNIs dejan de estar expuestos | `getBoletaDetail` + `Router.tsx` |
| **[D-19]** El cierre de sesión por 401 limpia de verdad la sesión | `axios.config.ts` |
| **[D-20]** `/admin/*` y las escrituras de tarifas exigen ADMINISTRADOR | `routes/api.php` + `Router.tsx` |
| **[D-21]** React Query con `staleTime`: de 32 a 11 peticiones/minuto en reposo | `App.tsx` |
| **[D-22]** Borrados tres componentes que nadie montaba y sondeaban la API | `components/solicitudes/`, `timers/` |
| **[D-23]** Productos deja de ir lento: DOM a la mitad y tecleo de ~1000 ms a ~2 ms | `DataTable.tsx`, `ProductosPage.tsx` |
| **[D-24]** El menú precarga los datos al pasar el ratón, ~580 ms antes del clic | `api/prefetch.ts`, `Sidebar`, `MobileNav` |
| **[D-25]** Productos pagina de 50 en 50: 2.596 nodos en vez de 28.255 | `DataTable.tsx`, `ProductosPage.tsx` |
| **[D-26]** Historial paginado: 1.683 nodos en vez de 24.555, tecleo de 1638 a 3,5 ms | `HistorialVentasPage.tsx` |
| **[D-27]** Buscadores aislados en los tres modales de productos | `BusquedaDiferida.tsx` + 3 modales |
| **[D-28]** Cerrar una cuenta ya cobrada deja de cobrarla otra vez | `processCheckout` |
| **[D-29]** El checkout emite boleta electrónica SUNAT (apagado por defecto) | `Support/Sunat/` |

> ⚠️ **Al desplegar esto:** todas las sesiones abiertas se invalidan (secreto
> rotado), y las 50 sesiones de caja históricas pasan a mostrar su descuadre real
> en vez de 0,00.

---

## Pendiente — corrompe datos

**3. [D-4] Cuatro reglas de stock incompatibles** · *leído*
Crear consumo, borrarlo, ajustar stock y editar items descuentan y reponen de
formas distintas. Solo `ajuste-stock` bloquea la fila. Borrar un consumo repone
stock que quizá nunca se descontó.

**4. [D-13] Correlativo de boleta sin bloqueo** · *leído*
`MAX(numero)` sin `FOR UPDATE`: dos cobros simultáneos pueden duplicar el número.

---

## Pendiente — rompe flujos

**6. [D-1] `POST /caja/egreso` no existe** · *verificado*
El frontend lo llama y recibe 404. Los egresos van por `/caja/movimiento`.
*Arreglo:* corregir la llamada del frontend, o declarar la ruta.

**7. `/caja/reabrir-conteo` no tiene pantalla** · *verificado*
La válvula de escape del arqueo existe en la API pero un administrador no puede
usarla sin llamarla a mano. Hueco de lo entregado en el arreglo de caja.

**8. Dos endpoints hermanos discrepan** · *verificado*
`cambiar-metodo` actualiza todas las boletas del ingreso (anuladas incluidas);
`cambiar-monto` solo la primera. 6 ingresos tienen varias boletas vivas.

**9. [D-28] Cuatro clientes pagaron el doble** · *verificado, la causa ya está cerrada*
De esos 6 ingresos con varias boletas vivas, **4 son el mismo importe cobrado dos
veces**: ING-2026-00351 (102,50 ×2), ING-2026-00419 (47,50 ×2), ING-2026-01118
(35,00 ×2) e ING-2026-00357 (6,00 ×2). **S/ 191 cobrados de más.**

La causa: al cobrar dejando un activo sin devolver, la cuenta quedaba en
`PENDIENTE_DEVOLUCION` con el importe en `monto_pagado_inicio` pero con
`pagado_inicio` todavía en 0 —ese flag solo se escribe al ABRIR la cuenta—. Al
volver el cliente con la llave, el segundo `/checkout` no descontaba lo ya pagado
(colgaba de ese flag) y la guarda de reentrada solo miraba `FINALIZADO`/`CERRADO`.

Cerrado por los dos lados: `processCheckout` descuenta ahora siempre
`monto_pagado_inicio`, y la interfaz ya no permite cobrar con activos pendientes
—se retiró el interruptor «Autorizar salida»—. El caso
`checkout.pendiente_devolucion_no_recobra` del harness lo fija.

*Queda por decidir:* qué hacer con los 4 cobros ya emitidos. Corregirlos exige
anular boletas y recuadrar las sesiones de caja afectadas.

---

## Pendiente — seguridad

**10. La identidad viaja en el cuerpo** · *leído*
`usuario_id` llega en el JSON, no en el token: cualquiera puede decir que es
quien quiera. Centralizado en `App\Support\Actor` con el interruptor
`AUTH_ENFORCE` para poder activarlo dominio a dominio.

**11. Fugas en solicitudes** · *leído*
`mis-resueltas?usuario_id=N` lee las de cualquiera sin token; `marcar-vista` no
comprueba autenticación ni propiedad.

**12. El login permite enumerar usuarios** · *leído*
401 si la contraseña falla, 403 si la cuenta está inactiva. La diferencia revela
qué usuarios existen.

**13. `/setup/fix-schema` sigue reescribiendo datos** · *verificado*
Ya exige rol de administrador, pero el cuerpo del método no se tocó: sigue
reprogramando reservas PENDIENTES y forzando duraciones a 20 minutos.

---

## Pendiente — limpieza

**14. Siete tablas muertas**, dos con datos dentro (`categorias`,
`configuracion_sistema`). Ver [05-modelo-de-datos.md](05-modelo-de-datos.md).

**15. Endpoints declarados que nadie llama**, sobre todo la familia
`/solicitudes-ajuste*`, duplicada de `/solicitudes/*`.

**16. `api/legacy/` salvo `Utils/JWT.php`** · *resuelto en agosto de 2026*
Se borró la copia de referencia; solo queda `Utils/JWT.php`, que sí se
ejecuta. Ver `api/legacy/README.md`.

**17. [D-11] El checkout nunca devuelve el número de boleta** · *verificado*
Cosmético: la boleta sí queda numerada, se pierde solo en la respuesta.

---

## Pendiente — facturación electrónica

Contexto completo en [08-facturacion-electronica.md](08-facturacion-electronica.md).
El módulo está implementado. El interruptor ya no vive solo en el `.env`: se
enciende desde **Administración → Facturación electrónica**, y la fila de
`facturacion_config` manda sobre `FACTURACION_HABILITADO`.

**18. El emisor configurado no es el sauna** · *verificado*
El tenant de la API de facturación es `20161515648 — MNY Systems`, entorno
`beta`, régimen NRUS; el RUC del sauna es `10480425109`. Lo que se emita así
**no tiene validez fiscal**. Hay que registrar el RUC del sauna con su
certificado digital y su clave SOL antes de encender nada en producción.

Desde el 2026-08-21 se ve en `/admin/facturacion`, y encender la emisión contra
ese emisor exige confirmarlo a mano.

**19. La cola de la API de facturación no procesa** · *verificado*
Todas las boletas de ese tenant creadas después del 2026-08-19 ~15:00 se quedan
en `enviado` y nunca llegan a `aceptado`; las anteriores sí llegaban. Es el
worker del servidor de facturación, no esta integración. Mientras siga así, los
comprobantes se crean y se firman pero **no llegan a SUNAT**.

**20. Anular o corregir una boleta no se propaga a SUNAT** · *leído*
`boletas/anular`, `cambiar-monto`, `cambiar-metodo` e `items/update` reescriben
la fila local y no tocan el comprobante. Una boleta electrónica aceptada solo se
revierte con **nota de crédito** o resumen de anulación, y eso no está hecho:
queda la incoherencia de «anulada aquí, viva ante SUNAT».

---

## Cosas del propio harness

- **Un timeout produce dos fallos.** Si una petición se cuelga, la siguiente
  arranca con estado inconsistente. Si ves dos fallos seguidos y el primero es un
  timeout, mira solo el primero.
- **Las claves duplicadas del manifiesto ya no pasan desapercibidas**: `ab.php`
  aborta si detecta una. Llegó a haber tres, y 270 casos escritos ejecutaban 267.
- **`TOKEN_QA` caduca en 2036.** Si se rota `JWT_SECRET`, hay que reacuñarlo; el
  comando está junto a la constante en `manifest.php`.
