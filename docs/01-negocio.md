# El negocio

Un **sauna / centro de baños termales** en Perú. Los clientes entran, pagan por
el acceso según su categoría, consumen productos y servicios dentro, y pagan al
salir. Hay caja física con arqueo por turnos.

Todos los importes están en **soles peruanos (S/)**. El IGV es del 18 % y va
cableado en el código como divisor `1.18`; no sale de configuración.

## Vocabulario

Estos términos aparecen en el código exactamente así. Conviene usarlos.

| Término | Qué es |
|---|---|
| **Ingreso** | La visita de un grupo de clientes. Se abre al entrar y se cierra al pagar. Es la unidad central del sistema |
| **Consumo** | Algo que el cliente toma dentro: producto, alquiler o servicio |
| **Boleta** | El comprobante fiscal que se emite al cobrar. Serie `B001` y correlativo |
| **Sesión de caja** | Un turno de caja: se abre con un fondo, se cierra con un arqueo |
| **Arqueo** | El recuento del efectivo al cerrar el turno |
| **Yape** | Aplicación peruana de pago por móvil. Muy usada. **No es efectivo**: el dinero llega a un teléfono, no al cajón |
| **Solicitud de ajuste** | Un cajero pide permiso al administrador para corregir una boleta ya emitida |
| **Tarifa** | El precio de acceso según categoría de persona |

## Categorías de acceso (tabla `tarifas`)

| Categoría | Precio | Nota |
|---|---|---|
| Niños | 6,00 | |
| Adolecentes | 10,00 | **escrita con errata en la base**, sin la `s` |
| Adulto | 12,00 | |
| Academia | 3,00 | |
| Señores | 10,00 | con `ñ` |

> ⚠️ **Estas dos erratas tienen consecuencias reales en el esquema.** El código
> convierte el nombre de la categoría en un nombre de columna
> (`BoletasController::tarifaToKey()`). Cuando no reconoce la categoría, genera
> el nombre a partir del texto: `Señores` → `cantidad_se_ores`, `Adolecentes` →
> `cantidad_adolecentes`. Por eso la tabla `ingresos` tiene **ocho** columnas
> `cantidad_*` donde deberían ser cinco. Ver
> [05-modelo-de-datos.md](05-modelo-de-datos.md).

Las tarifas son **editables desde la interfaz**, y crear una nueva **altera la
estructura de la tabla `ingresos` en caliente**: añade una columna y reescribe
la expresión de la columna GENERATED `total_personas`. Es de las cosas más
peligrosas del sistema.

## Roles

Tabla `roles`, asignados por `usuario_roles`. Un usuario puede tener varios.

| Rol | Activo | Usuarios | Para qué |
|---|---|---|---|
| ADMINISTRADOR | sí | 3 | Todo. Aprueba ajustes, reabre conteos, edita turnos cerrados |
| RECEPCIONISTA | sí | 2 | Atiende la entrada: ingresos, consumos, cobros |
| COCINA | sí | 6 | Ve las comandas de cocina |
| GERENTE | **no** | 0 | Existe pero está desactivado. Nadie lo tiene |

> ⚠️ **La autorización por rol se aplica solo donde importa.** El legacy no la
> comprobaba en ningún sitio. Hoy exigen ADMINISTRADOR: todo `/admin/*`, las
> escrituras de `/tarifas` —que alteran el esquema en caliente—,
> `/setup/fix-schema`, `/caja/reabrir-conteo` y editar boletas de una caja ya
> cerrada. `GET /tarifas` queda abierto porque lo usa el cobro.
>
> En el frontend, `SoloRoles` impide que COCINA llegue a pantallas que no le
> tocan, pero eso es comodidad: la protección real está en el servidor.

> ⚠️ **El resto de endpoints sigue sin comprobar quién llama.** El identificador
> de usuario viaja **en el cuerpo de la petición** (`usuario_id`), no en el
> token: cualquiera puede decir que es quien quiera. Está centralizado en
> `App\Support\Actor` para poder cambiarlo de golpe cuando se aborde.

## Quién usa qué pantalla

Rutas del frontend (`frontend/src/Router.tsx`):

| Ruta | Pantalla | Quién entra |
|---|---|---|
| `/dashboard` | Panel principal | todos |
| `/ingresos` | Cuentas activas: quién está dentro ahora | todos |
| `/ingresos/historial` | Historial y reajuste de ventas | todos |
| `/productos` | Inventario: stock, precios, alertas | todos |
| `/ingresos/nuevo` | Dar entrada a un grupo | **no COCINA** |
| `/caja` | Abrir, movimientos, arqueo, cerrar | **no COCINA** |
| `/reservas` | Agenda de recursos | **no COCINA** |
| `/perdidas` | Registro de mermas | **no COCINA** |
| `/reportes` | Ventas, métodos de pago, gerencial | **no COCINA** |
| `/admin/personal` | Alta y edición de empleados | **solo ADMINISTRADOR** |
| `/admin/configuracion` | Tarifas y ajustes del sistema | **solo ADMINISTRADOR** |
| `/boleta/:id` | Impresión del comprobante | cualquiera con sesión |
| `/login`, `/role-selection` | Acceso y elección de rol | público |

La pantalla `/staff` (fichaje) se retiró junto al PIN. Ver
[04-flujos-secundarios.md](04-flujos-secundarios.md).
