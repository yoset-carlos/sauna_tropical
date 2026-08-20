# 05 — Estados transversales

Todas las pantallas deben diseñar estos estados antes de considerarse terminadas.

## Carga

- Mostrar estructura estable; evitar saltos de layout.
- Usar skeleton solo cuando represente la forma real del contenido.
- No bloquear toda la pantalla por una consulta secundaria.
- Las tarjetas de cuentas activas deben aparecer progresivamente sin animaciones largas.
- La precarga al pasar por navegación puede mantenerse cuando reduzca esperas reales.

## Vacío

Un estado vacío explica qué significa y ofrece la acción correcta:

- Sin cuentas activas → `No hay clientes dentro` + `Registrar nueva entrada` para Recepción.
- Sin cuentas para Cocina → mensaje informativo, sin botón de nueva entrada.
- Sin ventas → explicar filtros y permitir limpiarlos.
- Sin movimientos de caja → indicar que aún no hay movimientos.
- Sin pérdidas → estado positivo, no una alerta.

## Error

- Mensaje en lenguaje de negocio.
- Conservar los datos ingresados siempre que sea seguro.
- Indicar acción recuperable: reintentar, corregir campo o abrir caja.
- No mostrar mensajes crudos del servidor como explicación principal.
- Un error de SUNAT no debe ocultar que el cobro interno fue exitoso.

## Éxito

- Confirmar qué cambió.
- Evitar modales de felicitación innecesarios.
- Ofrecer la siguiente acción relevante.
- Para cobro: importe, método, vuelto, comprobante y regreso a cuentas.

## Permisos

- No renderizar acciones que el rol no puede ejecutar.
- Si llega por URL o petición manual, la API debe responder 401/403 apropiadamente.
- No sustituir permiso con `disabled` cuando el usuario nunca podrá usar la acción.

## Concurrencia

Recepción y Cocina pueden modificar la misma cuenta desde dos equipos.

- Invalidar/refrescar cuenta después de agregar, corregir o devolver.
- Mostrar datos nuevos sin recargar manualmente.
- Antes de cobrar, refrescar y recalcular el total definitivo.
- Si la cuenta fue finalizada en otro equipo, cerrar modales obsoletos y comunicarlo.
- Evitar doble envío mediante botones bloqueados durante mutaciones e idempotencia donde corresponda.

## Accesibilidad

- Navegación completa por teclado en formularios y diálogos.
- Foco visible con verde accesible.
- Diálogos conservan y devuelven el foco.
- Iconos con etiqueta accesible cuando no tengan texto.
- El color nunca es la única señal de estado.
- Contraste mínimo WCAG AA.
- Áreas de interacción de 44×44 px cuando sea posible.

## Formatos

- Moneda: `S/ 0.00`.
- Fecha visible: formato local peruano.
- Hora: 24 horas.
- Cantidades y dinero: números tabulares.
- Nombres de estados: frase legible; no mostrar enums crudos.

## Confirmaciones

- Agregar consumo: sin confirmación extra.
- Deshacer reciente: inmediato y reversible.
- Marcar perdido: confirmar concepto e importe.
- Aplicar descuento: mostrar importe y motivo antes de cobrar.
- Cobrar: resumen final y una confirmación clara.
- Anular venta: motivo obligatorio y confirmación reforzada.

