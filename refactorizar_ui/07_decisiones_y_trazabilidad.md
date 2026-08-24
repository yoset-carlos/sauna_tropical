# 07 — Decisiones y trazabilidad

## Decisiones cerradas

| Tema | Decisión |
|---|---|
| Equipos | Una computadora en Recepción y una laptop en Cocina |
| Caja física | Una sola, sin turnos |
| Cierre | Prohibido si hay clientes dentro |
| Identificación | DNI opcional; nombre manual si no hay resultado |
| Categorías | Dinámicas; solo Administrador gestiona |
| Llaves | Cantidad manual |
| Pago inicial | Opcional; no finaliza la cuenta |
| Cuenta | Grupal |
| Cocina | Agrega todo tipo de consumo y opera temporizadores |
| Cocina y errores | Solo deshace lo recién agregado |
| Devoluciones | Recepción |
| Penalidad | Importe manual ingresado por Recepción |
| Descuento | Recepción y Administrador |
| Pagos | Efectivo, Yape y mixto |
| Factura | No existe |
| Boleta electrónica | Sí, como tipo de comprobante |
| Corrección cerrada | Solo Administrador, directa |
| Solicitudes de ajuste | Retirar del flujo principal |
| Reservas | Ocultar, no eliminar |
| Pérdidas | Mantener |
| Login | Conservar fotografías actuales |
| Referencia | Fula adaptado a verde, sin copia literal |

## Reglas aprobadas a partir de recomendaciones

- Las funciones peligrosas registran motivo y responsable.
- Recepción corrige consumos mientras la cuenta está activa.
- Después del cobro, solo Administrador corrige.
- Un DNI con cuenta activa no crea un duplicado accidental.
- La boleta puede emitirse posteriormente desde la venta.
- Saldo cero usa `Finalizar salida` y no muestra métodos de pago.
- Categorías históricas se desactivan en lugar de borrarse desde UI.

## Puntos que una IA no debe reinterpretar

- `Ticket` y `Boleta electrónica` son opciones visibles de comprobante; internamente puede existir un registro obligatorio de venta.
- `Pago adelantado` no equivale a salida.
- `Cocina puede ver el total` no significa que pueda cobrar o modificarlo.
- `Penalidad manual` no significa texto libre sin trazabilidad: debe tener concepto, monto, motivo y usuario.
- `Reservas ocultas` no significa borrar rutas, tablas o código.
- `Sin turnos` no significa caja permanentemente abierta: se abre y cierra por día.

## Deuda del código relevante al rediseño

- Usuario de caja fijo en `1`.
- Cocina tiene controles indebidos en el detalle actual.
- Rutas de consumos carecen de autorización completa.
- Marcar alquiler perdido no genera cargo automático.
- El flujo de egreso del frontend llama una ruta inexistente.
- Existen inconsistencias históricas en stock y múltiples boletas por ingreso.
- Reservas y solicitudes de ajuste existen pero no tienen uso real.

## Cómo registrar cambios futuros

Añadir una fila:

```text
Fecha | Módulo | Decisión anterior | Nueva decisión | Motivo | Aprobado por
```

No editar silenciosamente una regla aprobada si ya existe implementación basada en ella.

## Registro de cambios

| Fecha | Módulo | Decisión anterior | Nueva decisión | Motivo | Aprobado por |
|---|---|---|---|---|---|
| 2026-08-20 | 02 Estructura global | Header con reloj en tiempo real | Se retira el reloj | La ficha enumera lo que va a la derecha del header —estado de caja, notificaciones y usuario— y el reloj no está. Cada equipo muestra ya la hora del sistema. | Pendiente de revisión visual |
| 2026-08-20 | 02 Estructura global | Barra inferior con 4 destinos fijos | Máximo 4 destinos del rol, con etiqueta corta | A 390 px cada destino dispone de unos 90 px; «Cuentas activas» se cortaba a media palabra. Lo que cae fuera sigue en el drawer. | Pendiente de revisión visual |
| 2026-08-20 | 03 Inicio / 13 Reservas | Inicio ofrecía «+ Nueva Reserva» y «Ver Agenda» | Ocupa su lugar «Nueva entrada» | Era el último camino hacia el módulo oculto. La ficha 03 pide `Nueva entrada` como acción de Inicio. El rediseño del resto de Inicio sigue pendiente en su módulo. | Pendiente de revisión visual |
| 2026-08-20 | 02 / 12 Administración | El enlace a Configuración del menú de usuario comprobaba el rol `ADMIN` | Usa `useEsAdmin()` | `ADMIN` no existe en la tabla `roles` —el rol es `ADMINISTRADOR`—, así que el enlace no aparecía nunca. | Corrección de un fallo, no cambio de regla |
| 2026-08-20 | 06 Consumos y Cocina | «Cocina deshace solo lo recién agregado», sin regla verificable en servidor | Ventana de 10 minutos sobre `consumos.created_at` | `consumos` no tiene columna `usuario_id`, así que el servidor no puede preguntar quién creó el consumo. La ficha admite «una política equivalente verificable» y la antigüedad es la única disponible hoy. Límites asumidos: Cocina puede deshacer un consumo reciente que metiera Recepción, y no puede deshacer el suyo pasados 10 min. | **Decidido por la IA a falta de respuesta — revisar** |
| 2026-08-20 | 06 / 02 Permisos | Todas las rutas de `/consumos` abiertas | Escrituras en dos niveles: agregar/extender/iniciar y borrar → Recepción, Cocina y Admin; devolver alquiler y devolver llaves → solo Recepción y Admin. Lecturas siguen abiertas. | Las lecturas las necesita Cocina entera, así que el rol no filtraría a nadie, y `Rol::tiene()` consulta la base en cada llamada: `/timers/activos` se sondea en bucle y sería pagar rendimiento por cero seguridad. | Ficha 02 |
| 2026-08-20 | 04 Sistema visual | Escala tipográfica de Tailwind por defecto | Se sobrescribe con 11/14/16/18/22/28 px | La ficha 04 fija esa escala. Conviviendo con la de Tailwind habría dos escalas compitiendo en la misma pantalla. | Pendiente de revisión visual |
| 2026-08-21 | 04 Sistema visual | Tema claro único; la skill listaba el modo oscuro como prohibido | Dos temas, claro y oscuro, con preferencia claro/oscuro/automático por dispositivo | Lo pidió el propietario del sistema. El coste real no fue el tema sino la deuda que destapó: 2.311 clases de color fijas en 53 archivos que nunca llegaron a tokens, justo lo que `INSTRUCCIONES_PARA_IA.md` ya prohibía. Se migraron todas. De paso se corrigieron dos contrastes AA del modo claro (`ink-muted` 3.35:1 y `warning` 3.64:1) y se retiraron los degradados decorativos y las sombras de color que el propio documento 04 ya descartaba. | Propietario |
| 2026-08-21 | 04 Sistema visual / 02 Estructura global | Sin superficie de ayuda; «prohibido el movimiento permanente» y «la interfaz no debe pedir atención sobre sí misma» | Botón flotante de marca MYN abajo a la derecha, **con flotación permanente** de 4 px cada 6 s, que abre un panel de ayuda y soporte y un buscador con `Ctrl+K` | Lo pidió el propietario conociendo la regla que contradice. El movimiento se acota al mínimo perceptible: 4 px de recorrido, ciclo de 6 s, el botón quieto mientras el panel está abierto, y nada para quien haya pedido menos movimiento en su sistema —para lo cual hubo que añadir `MotionConfig reducedMotion="user"`, que faltaba y dejaba fuera de la preferencia a las seis pantallas que ya animaban con Motion—. La marca, azul sobre una paleta verde, se contiene por geometría: 28 px dentro de un disco de superficie neutra. | Propietario |
| 2026-08-24 | Arquitectura | `backend/` (PHP vanilla) se conservaba como sistema de reserva, junto a `backend_qa/` y `hotfix/` | Un solo backend: `api/`. Los tres se eliminan, y con `backend_qa/` se va el arnes de contrato A/B | Lo pidio el propietario. La migracion estaba cerrada desde hacia tiempo y las tres copias solo servian para que alguien apuntara a la equivocada: el valor de reserva de axios llevaba al legacy, y la guia de despliegue explicaba como revertir a el. Revertir ya no era retroceder una version, era servir un sistema distinto contra la misma base, porque la API tiene permisos, validaciones de cobro y facturacion electronica que el legacy no tiene. COSTE ASUMIDO: se pierden los 303 casos de `ab.php`, que comparaban respuesta y efectos en base de datos contra el sistema viejo. Antes de borrarlo se extrajeron las 76 divergencias declaradas a `docs/10-divergencias-con-el-legacy.md`, que era el conocimiento que el arnes guardaba. Sobreviven `lint_tx.php`, `concurrencia.php` y `doble_cobro.php`, que no necesitaban el lado A y cubren lo que el arnes era estructuralmente incapaz de ver. | Propietario |
