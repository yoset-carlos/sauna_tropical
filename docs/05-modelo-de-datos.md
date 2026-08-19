# Modelo de datos

27 tablas. Recuentos medidos sobre el snapshot de QA (agosto 2026).

## Tablas vivas

| Tabla | Filas | Papel |
|---|---|---|
| `ingresos` | 1.764 | La visita. Unidad central del sistema |
| `consumos` | 4.652 | Lo que se toma dentro: `VENTA`, `ALQUILER`, `SERVICIO` |
| `boletas` | 1.654 | Comprobante interno. Serie `B001` + correlativo propio |
| `boletas_sunat` | 0 | Estado de cada boleta ante SUNAT. Una fila por boleta |
| `clientes` | 1.483 | Por DNI. Se crean solos al buscar por DNI |
| `productos` | 304 | Inventario |
| `servicios_activos` | 123 | Temporizadores de los servicios en curso |
| `sesiones_caja` | 50 | Turnos de caja |
| `historial_stock` | 31 | Movimientos de inventario |
| `caja_movimientos` | 25 | Entradas y salidas manuales de caja |
| `categorias_producto` | 13 | Categorías de inventario |
| `usuario_roles` | 11 | Asignación de roles |
| `usuarios` | 8 | Empleados |
| `recursos` | 7 | Duchas, sillones… |
| `configuracion` | 6 | Ajustes del sistema |
| `tarifas` | 5 | Precios de acceso |
| `roles` | 4 | ADMINISTRADOR, GERENTE (inactivo), RECEPCIONISTA, COCINA |

## Tablas construidas pero vacías

Funcionalidad implementada que nadie usa todavía.

| Tabla | Módulo |
|---|---|
| `reservas` | Reservas |
| `asistencias` | Fichaje de personal |
| `perdidas` | Registro de mermas |
| `solicitudes_ajustes` | Solicitudes de ajuste (**esta es la real**) |

## Tablas MUERTAS — no las uses

Ningún código las referencia. Comprobado con `grep` sobre `api/app/` y
`backend/src/`.

| Tabla | Filas | Cuál es la buena |
|---|---|---|
| `categorias` | **15** | `categorias_producto` |
| `configuracion_sistema` | **10** | `configuracion` |
| `movimientos_caja` | 0 | `caja_movimientos` |
| `egresos_caja` | 0 | `caja_movimientos` con `tipo='EGRESO'` |
| `solicitudes_ajuste` | 0 | `solicitudes_ajustes` (con `s`) |
| `solicitudes_perdida` | 0 | `perdidas` |
| `auditoria` | 0 | no hay auditoría implementada |

> ⚠️ **`categorias` y `configuracion_sistema` tienen datos dentro.** Quien las mire
> pensará que están en uso. No lo están. Es la trampa más fácil de pisar de todo
> el esquema.

> ⚠️ `solicitudes_ajuste` (singular) sí recibe un `UPDATE` desde
> `BoletasController::markSolicitudAsCompleted()`. Como siempre está vacía, ese
> UPDATE no toca nunca ninguna fila. Es [D-14].

---

## Columnas GENERATED — nunca escribirlas

MySQL las calcula solo. Un `INSERT` o `UPDATE` que las incluya **falla**.

```sql
ingresos.total          = subtotal_acceso + subtotal_consumos + subtotal_servicios
                          - descuento + penalidad
ingresos.total_personas = cantidad_ninos + cantidad_adolescentes + cantidad_adultos
                          + cantidad_adultos_mayores + cantidad_academia
                          + cantidad_senores + cantidad_adolecentes + cantidad_se_ores
consumos.total          = cantidad * precio_unitario
```

## Las ocho columnas `cantidad_*` de `ingresos`

Deberían ser cinco. Son ocho porque `BoletasController::tarifaToKey()` convierte
el nombre de la categoría en nombre de columna, y cuando no la reconoce genera el
nombre a partir del texto:

| Columna | Suma actual | Origen |
|---|---|---|
| `cantidad_ninos` | 760 | correcta |
| `cantidad_adultos` | 2.207 | correcta |
| `cantidad_academia` | 45 | correcta |
| `cantidad_adultos_mayores` | 0 | correcta, sin uso |
| `cantidad_adolescentes` | **298** | correcta |
| `cantidad_adolecentes` | **196** | de la errata en `tarifas.categoria` |
| `cantidad_senores` | 0 | sin uso |
| `cantidad_se_ores` | **37** | de la `ñ` de «Señores» |

Es decir: **el recuento de adolescentes está partido en dos columnas** (298 + 196)
y los «Señores» viven solo en la corrupta.

`total_personas` suma las ocho, así que el total global es correcto. Alguien fue
previsor.

**[D-17] ARREGLADO.** `updateAjusteItems` escribía solo cinco nombres canónicos,
mientras que `getAjusteItems` devuelve las claves que produce
`TarifaColumnas::paraCategoria()` —`cantidad_adolecentes` y `cantidad_se_ores`—.
El precio se recalculaba bien y el recuento no se tocaba: corrigiendo de 2
adolescentes y 1 señor a 5 y 3, el cobro pasaba de 12 a 80 y `total_personas` se
quedaba en 3.

Ahora se recorre `TarifaColumnas::columnasDeCantidad()`, que lee las columnas
reales de la tabla. **Quien escriba cantidades debe usar esa lista**, no una fija:
lo que no se escribe conserva su valor viejo y `total_personas` lo sigue sumando.

---

## Otras trampas de columnas

- **`boletas.metodo_pago`** es `enum('EFECTIVO','YAPE','MIXTO')`, pero el código
  puede escribir `PLIN`, `TRANSFERENCIA` o `TARJETA`. Sin modo estricto se
  guardan como cadena vacía. Ver [D-12].
- **`boletas_sunat.numero_completo` NO es `boletas.serie`+`numero`.** Son dos
  contadores distintos: el interno va por 2.009 y el electrónico lo lleva la API
  de facturación en su propia serie `B001`. Intentar alinearlos es pedir un
  rechazo por número duplicado.
- **`boletas_sunat.total_enviado` puede superar a `boletas.total`.** El segundo
  es el saldo cobrado en el mostrador, ya sin el adelanto; el primero, la venta
  entera, que es lo que se declara. Difieren en ~1% de las cuentas.
- **`boletas_sunat.payload`** guarda el JSON tal como se envió. Los reintentos
  reutilizan ese JSON en vez de reconstruirlo: el descuento del checkout no se
  persiste en ninguna tabla y las tarifas pueden cambiar entremedias.
- **`boletas.monto_efectivo`** guarda el efectivo **neto de vuelto**. Un comentario
  del legacy afirmaba lo contrario; es falso — 1.599 de 1.604 boletas cumplen
  `total = efectivo + digital`. Ese comentario llegó a contaminar un fixture del
  harness.
- **`sesiones_caja.monto_final`** tiene dos significados según el estado: con la
  sesión `ABIERTA` es el recuento grabado por `/caja/contar`; con la sesión
  `CERRADA` es el efectivo contado del arqueo.
- **`sesiones_caja.total_ingresos_efectivo` / `_yape` / `_egresos`** estuvieron a
  0,00 en las 50 sesiones históricas porque ningún código las escribía. Desde el
  arreglo del arqueo se rellenan al cerrar, y sirven para saber si un arqueo está
  congelado.
- **`solicitudes_ajustes.usuario_id`** es `NOT NULL DEFAULT 1` y el código nunca la
  rellena: toda solicitud queda atribuida al usuario 1 en esa columna. El
  solicitante real está en `solicitante_id`.
- **Fechas `0000-00-00 00:00:00`** aparecen en datos antiguos. Varias consultas las
  convierten a NULL explícitamente.

## Convenciones que no siguen a Laravel

- Contraseñas en `usuarios.password_hash`, no `password`.
- El pivote `usuario_roles` tiene id propio, usa `rol_id` (no `role_id`) y
  **carece de `updated_at`**.
- La mayoría de las tablas solo tienen `created_at`.

Por eso casi todo el código nuevo usa SQL crudo vía `App\Support\Db` en vez de
Eloquent. El único modelo es `App\Models\Usuario`, y existe porque lo exige el
guard de autenticación.
