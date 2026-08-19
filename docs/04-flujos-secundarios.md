# Flujos secundarios

Todo lo que no es el flujo del dinero. Varios están **construidos pero sin usar**;
se indica en cada uno.

---

## Reservas

**Pantalla:** `/reservas` · **Tabla:** `reservas` (0 filas) · **Uso real: ninguno**

Agenda de recursos (`recursos`: duchas, sillones — 7 filas). Una reserva ocupa un
recurso en una franja horaria y puede convertirse en un ingreso al llegar el
cliente; el checkout la marca como `COMPLETADA`.

La detección de solapamiento **no es booleana, es por capacidad**: un recurso con
capacidad 3 admite tres reservas a la misma hora. Esa lógica es la más sutil del
módulo, y las precondiciones `reservas_sembradas` del harness existen para que la
rama se ejecute de verdad —con la tabla vacía nunca se dispara—.

---

## Asistencia del personal — RETIRADA

El fichaje por PIN se **eliminó** por decisión del responsable: nunca llegó a
usarse (0 empleados con PIN, 0 marcaciones en seis meses) y su mecanismo de
identificación era inseguro —no recibía usuario, solo 4 dígitos, así que probaba
contra todos los empleados y se quedaba con el primero que casara; con dos PIN
iguales fichabas a la persona equivocada—.

Se retiraron: `POST /auth/login-pin`, los tres endpoints `/asistencia/*`, el
modal de fichaje, la página «Estado de Turno» y su ruta. Copias en el scratchpad
de la sesión.

La columna `usuarios.pin_code` y la tabla `asistencias` **se conservan** —vacías—:
borrarlas es un cambio de esquema y es otra decisión.

Si algún día se quiere fichaje, la forma correcta es que el PIN **confirme** una
identidad ya elegida (lista de personal con foto → PIN), no que la adivine.

---

## Solicitudes de ajuste

**Endpoints:** `/solicitudes/*` · **Tabla:** `solicitudes_ajustes` (0 filas)

El flujo previsto: un cajero pide permiso para corregir una boleta, un
administrador aprueba o rechaza, el cajero corrige, la solicitud se cierra.

**Dos familias de rutas para lo mismo:** `/solicitudes/*` y `/solicitudes-ajuste*`
apuntan al mismo controlador. El frontend usa solo la primera; la segunda está
declarada y muerta.

**[D-14] ARREGLADO.** El último paso no ocurría: el código escribía en
`solicitudes_ajuste` (sin `s`), una tabla vestigial siempre vacía. Ojo con el
detalle, porque arreglar solo el nombre habría sido **peor que el fallo**: la
transición era PENDIENTE → APROBADA, así que el cajero se habría aprobado a sí
mismo con solo editar. Ahora es **APROBADA → COMPLETADA**; si nadie la aprobó,
editar no la toca.

> ⚠️ Fugas de autorización conocidas: `GET /solicitudes/mis-resueltas?usuario_id=N`
> devuelve las de cualquiera **sin token**, y `marcar-vista` no comprueba ni
> autenticación ni propiedad.

> ⚠️ «No encontrada» devuelve **500**, no 404: el error viaja como excepción hasta
> el catch genérico. Y fallar la autenticación da **401** al crear pero **400** al
> aprobar o rechazar.

---

## Inventario

**Pantalla:** `/productos` · **Tabla:** `productos` (304 filas) · **En uso**

Stock, precios, categorías (`categorias_producto`), alertas de mínimo. El
histórico de movimientos va a `historial_stock` (31 filas).

> ⚠️ Ver [D-4] en [03-flujo-del-dinero.md](03-flujo-del-dinero.md): las reglas de
> stock son incompatibles entre sí según por dónde se toque.

> ⚠️ `GET /productos/alertas` está declarado y **nadie lo llama**. El aviso de stock
> bajo del dashboard sale de `/dashboard/metrics`.

**Pérdidas** (`/perdidas`, tabla `perdidas`, 0 filas): registro de mermas.
Construido, sin uso real.

---

## Reportes

**Pantalla:** `/reportes` · **En uso**

Cinco endpoints de solo lectura: `ventas-diarias`, `productos-vendidos`,
`detalle-movimientos`, `metodos-pago`, `gerencial`. Todos aceptan rango de fechas.

> ⚠️ Dos de estas consultas violan `ONLY_FULL_GROUP_BY`. Funcionan porque el
> `sql_mode` de este servidor no lo incluye; en un MySQL con la configuración por
> defecto fallarían.

---

## Dashboard

**Pantalla:** `/dashboard` · **Endpoint:** `GET /dashboard/metrics`

Métricas del día: ingresos, servicios activos, cuentas abiertas, personas dentro,
alertas de stock. Lee también las solicitudes pendientes.

---

## Administración

- **`/admin/personal`** — alta, edición, activación y borrado de empleados
  (`usuarios`, `usuario_roles`). Las contraseñas usan bcrypt coste 10, fijado en
  `config/hashing.php` para que los hashes nuevos sean indistinguibles de los del
  legacy.

  El **borrado** (`POST|DELETE /admin/users/delete`) es un endpoint nuevo: el
  legacy no lo tenía. Borra de verdad la fila, y por eso solo se permite cuando
  el empleado no ha dejado rastro en `ingresos`, `boletas`, `sesiones_caja`,
  `caja_movimientos`, `historial_stock`, `asistencias`, `perdidas` ni
  `solicitudes_ajustes`. Con historial responde **409** con el detalle de dónde
  lo tiene, y la salida correcta es desactivarlo con `/admin/users/toggle`.
  Tampoco se puede uno borrar a sí mismo.

  > ⚠️ `usuarios` **no tiene ni una FOREIGN KEY apuntándola** en el esquema real,
  > así que MySQL dejaría borrar al cajero que abrió cincuenta cajas y firmó mil
  > boletas sin rechistar: el historial quedaría colgando de un id inexistente.
  > La comprobación de rastro es lo único que lo impide.
- **`/admin/configuracion`** — tarifas y ajustes (`configuracion`, 6 filas).

> ⚠️ Crear o editar una **tarifa** altera la estructura de `ingresos` en caliente:
> añade una columna `cantidad_*` y reescribe la expresión de la columna GENERATED
> `total_personas`. Es la operación más peligrosa del sistema y la única que hace
> DDL en producción de forma rutinaria.

---

## Setup

`GET /setup/fix-schema` — repara el esquema añadiendo columnas que falten.

> ⚠️ Además del DDL que anuncia, **reescribe datos de negocio**: fuerza a 20
> minutos la duración de productos y recursos cuyo nombre contenga «Ducha»,
> «Sillon» o «Masa», y **reprograma todas las reservas PENDIENTES**. Comprobado:
> una reserva de 10:00 a 11:00 quedó en 10:00–10:20.
> Desde la fase 12 **exige rol de ADMINISTRADOR** (única divergencia deliberada de
> esa fase). El cuerpo del método no se tocó: sigue reescribiendo datos.
