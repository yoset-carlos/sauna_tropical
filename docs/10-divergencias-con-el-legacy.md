# 10 — Divergencias deliberadas con el sistema anterior

Durante la migración de `backend/` (PHP vanilla) a `api/` (Laravel) hubo un
arnés de contrato que ejecutaba los dos sistemas contra la misma base y comparaba
respuesta y efectos en base de datos, caso por caso. Cada vez que el sistema
nuevo se comportaba distinto **a propósito**, la diferencia se declaraba por
escrito en lugar de silenciarla.

El arnés se retiró cuando se eliminó la copia del legacy: sin el sistema viejo
no hay con qué comparar. Este documento es lo que quedó de él, y es la parte que
importaba: **76 divergencias, con su motivo**.

No es historia muerta. Cuando alguien pregunte «¿por qué el cobro devuelve 422 si
antes pasaba?» o «¿por qué anular exige administrador?», la respuesta está aquí.

Casi todas caen en cuatro familias:

- **Permisos reales.** El legacy dejaba abiertos endpoints que mueven dinero,
  stock y comprobantes; varios ni siquiera pedían sesión.
- **Validación de importes.** Cobros que no cubrían el total, descuentos
  negativos y métodos de pago inexistentes entraban sin protestar.
- **Avisos de PHP.** El legacy imprimía HTML suelto antes del JSON al leer
  claves de array inexistentes. Mismo estado, mismo JSON, mismo efecto en base.
- **Facturación electrónica.** Columnas y respuestas que el legacy no tenía.

---

## Admin

### `admin.users.delete.sin_id`

- **estado** — endpoint nuevo: el legacy no tiene borrado de personal y responde 404
- **cuerpo** — A devuelve el 404 del legacy; B el sobre 422

### `admin.users.delete.inexistente`

- **cuerpo** — A devuelve el 404 del legacy; B «Usuario no encontrado»

### `admin.users.delete.a_si_mismo`

- **estado** — endpoint nuevo: el legacy no tiene borrado de personal y responde 404
- **cuerpo** — A devuelve el 404 del legacy; B el sobre 409
- **efectos en BD** — ninguno en los dos lados: nadie borra nada

### `admin.users.delete.con_rastro`

- **estado** — endpoint nuevo: el legacy no tiene borrado de personal y responde 404
- **cuerpo** — A devuelve el 404 del legacy; B el 409 con el detalle del historial
- **efectos en BD** — ninguno en los dos lados: el usuario se conserva

### `admin.users.delete.ok`

- **estado** — endpoint nuevo: el legacy no tiene borrado de personal y responde 404
- **cuerpo** — A devuelve el 404 del legacy; B confirma el borrado
- **efectos en BD** — A conserva al usuario 9201; B lo borra junto a su rol

### `admin.users.delete.sin_rol`

- **estado** — endpoint nuevo: A responde 404, B 403 por falta de rol
- **cuerpo** — A devuelve el 404 del legacy; B el sobre 403
- **efectos en BD** — ninguno en los dos lados

### `admin.users.sin_token`

- **estado** — A lista los usuarios a cualquiera; B exige sesión
- **cuerpo** — A devuelve la lista; B el sobre 401

### `admin.users.store.sin_rol`

- **estado** — A deja crear el usuario a cualquiera; B exige ADMINISTRADOR
- **cuerpo** — A confirma el alta; B el sobre 403
- **efectos en BD** — A crea la cuenta; B no escribe nada


## Boletas

### `boletas.detalle.sin_sesion`

- **estado** — A expone la boleta a cualquiera; B exige sesión
- **cuerpo** — A devuelve nombre, DNI e importes; B el sobre 401

### `boletas.anular.caja_cerrada_sin_token`

- **estado** — B exige administrador porque la caja de esa boleta ya se cerró
- **cuerpo** — B devuelve el sobre 401 en vez de «Boleta anulada»
- **efectos en BD** — A anula la boleta de un turno ya cerrado; B no la toca

### `boletas.anular.caja_cerrada_sin_rol`

- **estado** — B exige rol ADMINISTRADOR; el legacy no mira quién llama
- **cuerpo** — B devuelve el sobre 403
- **efectos en BD** — A anula; B no

### `boletas.items_update.actualiza_el_recuento`

- **efectos en BD** — A deja el recuento sin tocar (total_personas 3 con cobro de 80); B escribe todas las columnas cantidad_* y deja total_personas 8

### `boletas.cambiar_monto.completa_la_solicitud_aprobada`

- **efectos en BD** — A no cierra la solicitud (escribe en la tabla vestigial); B la pasa de APROBADA a COMPLETADA

### `boletas.cambiar_metodo.plin_rechazado`

- **estado** — A acepta PLIN y deja metodo_pago vacío; B lo rechaza con 422
- **cuerpo** — A confirma el cambio; B el sobre 422
- **efectos en BD** — A reescribe los importes de la boleta; B no la toca


## Caja

### `caja.sesion_actual.sin_token`

- **estado** — A no autentica y responde 200; B exige token — ficha 09 del rediseño
- **cuerpo** — A devuelve la sesión; B el sobre 401

### `caja.abrir.sin_token`

- **estado** — A no autentica y abre la caja; B exige token
- **cuerpo** — A confirma la apertura; B el sobre 401
- **efectos en BD** — A inserta la sesión a nombre del usuario 1; B no inserta nada

### `caja.movimiento.sin_token`

- **estado** — A no autentica y registra el movimiento; B exige token
- **cuerpo** — A confirma el registro; B el sobre 401
- **efectos en BD** — A inserta el movimiento a nombre del usuario 1; B no inserta nada

### `caja.sesion_detalle`

- **cuerpo** — B añade arqueo_congelado; ver el bloque de divergencias del arqueo

### `caja.abrir.ya_abierta`

- **cuerpo** — A dice «Ya tienes una sesión abierta»; B, «Ya hay una sesión abierta»

### `caja.cerrar.sin_sesion`

- **cuerpo** — A dice «No tienes una sesión abierta»; B, «No hay una sesión abierta»

### `caja.sesion_actual.con_actividad`

- **cuerpo** — B unifica neto_efectivo y monto_esperado en 160; A daba 160 y 190

### `caja.contar.primera_vez`

- **estado** — endpoint nuevo: el legacy no lo tiene y responde 404
- **cuerpo** — A devuelve el 404 del legacy; B el resultado del conteo
- **efectos en BD** — B graba el recuento en monto_final con la sesión aún abierta

### `caja.contar.sin_sesion`

- **estado** — endpoint nuevo: A responde 404, B 400 porque no hay caja abierta
- **cuerpo** — mensajes distintos por el mismo motivo

### `caja.reabrir_conteo.sin_rol`

- **estado** — endpoint nuevo: A responde 404, B 403 por falta de rol
- **cuerpo** — A devuelve el 404 del legacy; B el sobre 403

### `caja.reabrir_conteo.admin`

- **estado** — endpoint nuevo: A responde 404
- **cuerpo** — A devuelve el 404 del legacy; B confirma la reapertura

### `caja.cerrar.con_actividad`

- **efectos en BD** — A guarda diferencia −40 (Yape como efectivo); B guarda 0 y congela el desglose

### `caja.sesion_detalle.abierta`

- **cuerpo** — saldo_teorico sin Yape (160 en vez de 190) y campo arqueo_congelado nuevo

### `caja.sesion_detalle.cerrada`

- **cuerpo** — B añade arqueo_congelado: false — cifras recalculadas, no las firmadas

### `caja.movimiento.usuario_sin_caja_usa_la_ajena`

- **efectos en BD** — A imputa el movimiento al usuario 2 que pide el cuerpo; B al 1 del token


## Checkout

### `checkout.sin_token`

- **estado** — A cobra sin pedir nada; B exige sesion
- **cuerpo** — A devuelve la boleta creada; B el sobre 401
- **efectos en BD** — A emite boleta y finaliza el ingreso; B no escribe nada

### `checkout.cocina`

- **estado** — A deja cobrar a COCINA; B exige RECEPCIONISTA o ADMINISTRADOR
- **cuerpo** — A devuelve la boleta creada; B el sobre 403
- **efectos en BD** — A emite boleta y finaliza el ingreso; B no escribe nada

### `checkout.firma_el_del_token`

- **efectos en BD** — A firma la boleta con el usuario 2 del cuerpo; B con el 9 del token
- **cuerpo** — B anade el bloque `sunat` con el estado del comprobante electronico; A no emite a SUNAT (facturacion electronica, docs/08)

### `checkout.descuento_negativo`

- **estado** — A acepta el descuento negativo y cobra 87 por una cuenta de 37; B lo rechaza
- **cuerpo** — A devuelve la boleta creada; B el sobre 422
- **efectos en BD** — A emite boleta de 87,00; B no escribe nada

### `checkout.penalidad_negativa`

- **estado** — A acepta la penalidad negativa como descuento encubierto; B la rechaza
- **cuerpo** — A devuelve la boleta creada; B el sobre 422
- **efectos en BD** — A emite boleta de 17,00 por una cuenta de 37; B no escribe nada

### `checkout.descuento_mayor_que_la_cuenta`

- **estado** — A deja la cuenta a cero con un descuento imposible; B lo rechaza
- **cuerpo** — A devuelve la boleta creada; B el sobre 422
- **efectos en BD** — A emite boleta de 0,00 y finaliza el ingreso; B no escribe nada

### `checkout.descuento_valido`

- **cuerpo** — B anade el bloque `sunat` con el estado del comprobante electronico; A no emite a SUNAT (facturacion electronica, docs/08)
- **efectos en BD** — B escribe las columnas `sunat_*` de `boletas` (migracion 2026_08_21_boletas_datos_sunat); A las deja a NULL

### `checkout.devolver_todo_ok`

- **efectos en BD** — A suma al ingreso el importe entregado (vuelto incluido) y deja las columnas `sunat_*` a NULL; B suma lo realmente cobrado y las escribe
- **cuerpo** — B anade el bloque `sunat` con el estado del comprobante electronico; A no emite a SUNAT (facturacion electronica, docs/08)

### `checkout.permitir_pendientes`

- **efectos en BD** — A suma al ingreso el importe entregado (vuelto incluido) y deja las columnas `sunat_*` a NULL; B suma lo realmente cobrado y las escribe
- **cuerpo** — B anade el bloque `sunat` con el estado del comprobante electronico; A no emite a SUNAT (facturacion electronica, docs/08)

### `checkout.pendiente_devolucion_no_recobra`

- **cuerpo** — A cobra otra vez los 20,50 ya pagados; B los descuenta y cierra a 0
- **efectos en BD** — A emite una segunda boleta de 20,50; B una de 0,00

### `checkout.tarjeta_rechazada`

- **estado** — A cobra y deja metodo_pago vacío; B rechaza el cobro con 422
- **cuerpo** — A devuelve la boleta creada; B el sobre 422
- **efectos en BD** — A emite boleta y finaliza el ingreso; B no escribe nada

### `checkout.plin_rechazado`

- **estado** — A cobra y deja metodo_pago vacío; B rechaza el cobro con 422
- **cuerpo** — A devuelve la boleta creada; B el sobre 422
- **efectos en BD** — A emite boleta y finaliza el ingreso; B no escribe nada

### `checkout.vuelto_descuadra_el_ingreso`

- **efectos en BD** — A suma al ingreso el importe entregado (vuelto incluido) y deja las columnas `sunat_*` a NULL; B suma lo realmente cobrado y las escribe
- **cuerpo** — B anade el bloque `sunat` con el estado del comprobante electronico; A no emite a SUNAT (facturacion electronica, docs/08)

### `checkout.pago_insuficiente`

- **estado** — A acepta 20 por una cuenta de 37; B lo rechaza
- **cuerpo** — A confirma el cobro; B dice cuanto falta
- **efectos en BD** — A emite boleta de 37,00 con 20,00 en el cajon; B no escribe nada

### `checkout.pago_insuficiente.mixto`

- **estado** — A acepta 20 repartidos por una cuenta de 37; B lo rechaza
- **cuerpo** — A confirma el cobro; B dice cuanto falta
- **efectos en BD** — A emite boleta de 37,00 con 20,00 cobrados; B no escribe nada

### `checkout.pago_exacto`

- **cuerpo** — B anade el bloque `sunat` con el estado del comprobante electronico; A no emite a SUNAT (facturacion electronica, docs/08)
- **efectos en BD** — B escribe las columnas `sunat_*` de `boletas` (migracion 2026_08_21_boletas_datos_sunat); A las deja a NULL

### `checkout.metodo_mixto`

- **efectos en BD** — A suma al ingreso el importe entregado (vuelto incluido) y deja las columnas `sunat_*` a NULL; B suma lo realmente cobrado y las escribe
- **cuerpo** — B anade el bloque `sunat` con el estado del comprobante electronico; A no emite a SUNAT (facturacion electronica, docs/08)


## Clientes

### `clientes.store.ok`

- **avisos php** — HALLAZGOS.md §1 · aprobada por el dueño


## Consumos

### `consumos.store.sin_token`

- **estado** — A no autentica y crea el consumo; B exige token
- **cuerpo** — A confirma el alta; B el sobre 401
- **efectos en BD** — A inserta el consumo y descuenta stock; B no toca nada

### `consumos.devolver.cocina`

- **estado** — A deja devolver a cualquiera; B exige RECEPCIONISTA o ADMINISTRADOR
- **cuerpo** — A confirma la devolución; B el sobre 403
- **efectos en BD** — A cambia estado_alquiler; B no toca nada

### `consumos.delete.cocina_reciente`

- **avisos php** — HALLAZGOS.md §1 · aprobada por el dueño

### `consumos.delete.cocina_antiguo`

- **avisos php** — HALLAZGOS.md §1 · aprobada por el dueño
- **estado** — A deja borrar cualquier consumo a cualquiera; B limita a Cocina a los recientes
- **cuerpo** — A confirma el borrado; B el sobre 403
- **efectos en BD** — A borra la fila y repone stock fantasma; B no toca nada

### `consumos.delete.recepcion_antiguo`

- **avisos php** — HALLAZGOS.md §1 · aprobada por el dueño

### `consumos.delete.por_post`

- **avisos php** — HALLAZGOS.md §1 · aprobada por el dueño

### `consumos.delete.por_verbo_delete`

- **avisos php** — HALLAZGOS.md §1 · aprobada por el dueño

### `consumos.delete.repone_stock_fantasma`

- **avisos php** — HALLAZGOS.md §1 · aprobada por el dueño


## Ingresos

### `ingresos.anular.dos_veces`

- **efectos en BD** — A deja `boletas.anulada_por` a NULL; B lo firma con el usuario del token. El motivo sigue siendo el literal de siempre cuando la peticion no manda uno, que es lo que hace este caso

### `ingresos.anular.sin_token`

- **estado** — A anula sin pedir nada; B exige sesión
- **cuerpo** — A confirma la anulación; B el sobre 401
- **efectos en BD** — A anula el ingreso y repone el stock; B no escribe nada

### `ingresos.anular.cocina`

- **estado** — A deja anular a COCINA; B exige ADMINISTRADOR
- **cuerpo** — A confirma la anulación; B el sobre 403
- **efectos en BD** — A anula el ingreso y repone el stock; B no escribe nada

### `ingresos.anular.recepcionista`

- **estado** — A deja anular a RECEPCIONISTA; B exige ADMINISTRADOR
- **cuerpo** — A confirma la anulación; B el sobre 403
- **efectos en BD** — A anula el ingreso y repone el stock; B no escribe nada

### `ingresos.store.adelanto_tarjeta_rechazado`

- **estado** — A acepta el adelanto con tarjeta; B lo rechaza con 422
- **cuerpo** — A devuelve el ingreso creado; B el sobre 422
- **efectos en BD** — A crea ingreso, cliente y boleta con metodo_pago vacio; B no escribe nada

### `ingresos.store.adelanto_plin_rechazado`

- **estado** — A acepta el adelanto con Plin; B lo rechaza con 422
- **cuerpo** — A devuelve el ingreso creado; B el sobre 422
- **efectos en BD** — A crea ingreso, cliente y boleta con metodo_pago vacio; B no escribe nada

### `ingresos.devolver_llaves.cocina`

- **estado** — A deja devolver llaves a cualquiera; B exige RECEPCIONISTA o ADMINISTRADOR
- **cuerpo** — A confirma la devolución; B el sobre 403
- **efectos en BD** — A descuenta las llaves pendientes; B no toca nada


## Productos

### `productos.update.ok`

- **avisos php** — HALLAZGOS.md §1 · aprobada por el dueño

### `productos.update.inexistente`

- **avisos php** — HALLAZGOS.md §1 · aprobada por el dueño


## Reservas

### `reservas.store.ok`

- **avisos php** — HALLAZGOS.md §1 · aprobada por el dueño

### `reservas.store.recurso_inexistente`

- **avisos php** — HALLAZGOS.md §1 · aprobada por el dueño

### `reservas.store.conflicto`

- **avisos php** — HALLAZGOS.md §1 · aprobada por el dueño

### `reservas.store.cabe_por_capacidad`

- **avisos php** — HALLAZGOS.md §1 · aprobada por el dueño

### `reservas.store.estados_no_bloquean`

- **avisos php** — HALLAZGOS.md §1 · aprobada por el dueño

### `reservas.store.dni_reusa_cliente`

- **avisos php** — HALLAZGOS.md §1 · aprobada por el dueño

### `reservas.store.dni_crea_cliente`

- **avisos php** — HALLAZGOS.md §1 · aprobada por el dueño

### `reservas.update.se_excluye_a_si_misma`

- **avisos php** — HALLAZGOS.md §1 · aprobada por el dueño

### `reservas.update.mueve_horario`

- **avisos php** — HALLAZGOS.md §1 · aprobada por el dueño


## Setup

### `setup.fix_schema`

- **estado** — B exige rol ADMINISTRADOR; el legacy no pide nada
- **cuerpo** — B devuelve el sobre 401 en vez del log del DDL
- **efectos en BD** — B no llega a ejecutar los UPDATE de productos y reservas

### `setup.fix_schema.reescribe_reservas`

- **estado** — B exige rol ADMINISTRADOR
- **cuerpo** — B devuelve el sobre 401
- **efectos en BD** — A reprograma las reservas PENDIENTES; B las deja intactas


## Tarifas

### `tarifas.store.sin_rol`

- **estado** — A deja crear la tarifa a cualquiera; B exige ADMINISTRADOR
- **cuerpo** — A confirma; B el sobre 403
- **efectos en BD** — A inserta la tarifa; B no
- **estructura de tablas** — A añade una columna a `ingresos`; B no toca el esquema


---

## Qué queda de aquel arnés

En `api/tools/contract/` sobreviven las herramientas que no necesitaban el
sistema viejo para funcionar:

| Herramienta | Qué comprueba |
|---|---|
| `lint_tx.php` | Que ningún camino de error salga con `return` dentro de una transacción. Análisis estático sobre `api/app`. |
| `concurrencia.php` | Que la API aguante peticiones simultáneas. El arnés A/B era estructuralmente ciego a esto: restauraba la base entre caso y caso. |
| `doble_cobro.php` | Que dos cobros simultáneos de la misma cuenta no se cuelen los dos. |
| `snapshot.php` | Crea y restaura la base de QA (`sauna_qa`) que usan las dos anteriores. |

`HALLAZGOS.md` conserva el detalle largo de lo que encontró la migración.
