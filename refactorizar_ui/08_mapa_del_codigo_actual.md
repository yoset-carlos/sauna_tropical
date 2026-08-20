# 08 — Mapa del código actual

Este mapa orienta la inspección. No implica que cada archivo deba conservar su forma actual.

## Acceso y roles

### Frontend

- `frontend/src/pages/auth/LoginPage.tsx`
- `frontend/src/pages/auth/RoleSelectionPage.tsx`
- `frontend/src/pages/auth/PanelPromocional.tsx`
- `frontend/src/pages/auth/slides.ts`
- `frontend/src/store/useAuthStore.ts`
- `frontend/src/Router.tsx`

### Backend

- `api/app/Http/Controllers/AuthController.php`
- `api/app/Http/Middleware/RequiereRol.php`
- `api/app/Support/Rol.php`
- `api/app/Support/Actor.php`

### Atención

- Un usuario puede tener varios roles.
- La protección real debe estar en API.
- Parte de la identidad todavía se recibe en el cuerpo de la petición.

## Estructura global

- `frontend/src/components/layout/MainLayout.tsx`
- `frontend/src/components/layout/Header.tsx`
- `frontend/src/components/layout/Sidebar.tsx`
- `frontend/src/components/layout/MobileNav.tsx`
- `frontend/src/index.css`
- `frontend/src/components/ui/*`

### Atención

- Header y Sidebar actuales contienen gradientes, blur, animaciones y sombras que contradicen el nuevo sistema.
- `Button` y `Card` actuales aplican estilos decorativos globales.
- La navegación debe cambiar por rol y ocultar Reservas.

## Inicio

- `frontend/src/pages/DashboardPage.tsx`
- `api/app/Http/Controllers/DashboardController.php`
- `GET /dashboard/metrics`

### Atención

- El dashboard actual contiene métricas; priorizar acciones/alertas operativas.
- Cocina no necesita resumen financiero.

## Nuevo ingreso

- `frontend/src/pages/ingresos/NewIngresoPage.tsx`
- `frontend/src/components/ingresos/CustomerSelector.tsx`
- `frontend/src/components/ingresos/NewCustomerModal.tsx`
- `api/app/Http/Controllers/IngresosController.php`
- `api/app/Http/Controllers/ClientesController.php`
- `GET /tarifas`
- `GET /clientes/search`
- `GET /clientes/consultar-dni`
- `GET /ingresos/check-status`
- `POST /ingresos`

### Atención

- Pago anticipado crea un comprobante interno y exige caja.
- Las categorías se convierten en columnas dinámicas de `ingresos`.
- Existen nombres históricos con errores ortográficos que afectan columnas.
- No hardcodear cinco categorías canónicas.

## Cuentas activas

- `frontend/src/pages/ActiveAccountsPage.tsx`
- `frontend/src/components/ingresos/DetalleIngresoModal.tsx`
- `frontend/src/components/ingresos/AddPersonasModal.tsx`
- `GET /ingresos/activos`
- `POST /ingresos/agregar-personas`
- `POST /ingresos/devolver-llaves`
- `POST /ingresos/anular`

### Atención

- La tarjeta actual ya distingue Cocina parcialmente.
- El detalle permite a Cocina acciones no aprobadas.
- Anular ingreso es solo Administrador.
- La cuenta puede tener monto pagado inicial y seguir activa.

## Consumos y temporizadores

- `frontend/src/components/cuentas/ConsumoModal.tsx`
- `frontend/src/components/timers/ServicioTimer.tsx`
- `frontend/src/context/TimerContext.tsx`
- `api/app/Http/Controllers/ConsumosController.php`
- `/consumos*`
- `/timers/activos`
- `/ingresos/timers`

### Atención

- Cocina filtra categorías por ubicación y algunos IDs históricos.
- El modal permite deshacer registros de su sesión.
- El detalle permite eliminar consumos anteriores sin control suficiente.
- Stock tiene reglas incompatibles según operación.
- Los temporizadores son de las consultas más frecuentes.

## Cobro y salida

- `frontend/src/components/cuentas/CheckoutModal.tsx`
- `api/app/Http/Controllers/BoletasController.php`
- `POST /checkout`

### Atención

- Solo Efectivo, Yape y Mixto son válidos.
- Debe restarse siempre `monto_pagado_inicio`.
- No recuperar el camino histórico `PENDIENTE_DEVOLUCION`.
- Cobro exige caja abierta.
- Descuento no estaba persistido de forma suficiente para emisión diferida.
- Correlativo interno tiene riesgo de concurrencia documentado.

## Comprobantes

- `frontend/src/components/boletas/ReciboVenta.tsx`
- `frontend/src/pages/BoletaViewPage.tsx`
- `api/app/Http/Controllers/BoletaElectronicaController.php`
- `api/app/Support/Facturacion/*`
- `/boletas/detalle`
- `/boletas/emitir`
- `/boletas/sunat`
- `/boletas/pdf`

### Atención

- Ticket interno y boleta SUNAT tienen numeraciones diferentes.
- La boleta SUNAT es opcional y puede quedar pendiente.
- Fallo SUNAT no significa fallo del cobro.
- Anulación interna no equivale automáticamente a anulación fiscal.

## Ventas y correcciones

- `frontend/src/pages/HistorialVentasPage.tsx`
- `frontend/src/components/reportes/DetalleVentaModal.tsx`
- `frontend/src/components/reportes/AjusteAdminModal.tsx`
- `frontend/src/components/reportes/SolicitarAjusteModal.tsx`
- `api/app/Http/Controllers/SolicitudAjusteController.php`
- `/boletas/cambiar-metodo`
- `/boletas/cambiar-monto`
- `/boletas/items/update`
- `/boletas/anular`

### Atención

- Retirar solicitud de ajuste del flujo principal.
- Solo Administrador corrige una venta cerrada.
- Endpoints hermanos seleccionan boletas de forma inconsistente cuando hay varias.
- Una corrección con boleta SUNAT puede requerir proceso fiscal adicional.

## Caja

- `frontend/src/pages/CajaPage.tsx`
- `frontend/src/components/caja/*`
- `api/app/Http/Controllers/CajaController.php`
- `api/app/Http/Controllers/SesionCajaController.php`
- `/caja/*`

### Atención

- Usuario de caja fijo `1`.
- Frontend llama un endpoint de egreso inexistente.
- Cierre a ciegas ya existe en backend.
- Reabrir conteo no tiene UI.
- Debe añadirse bloqueo explícito por cuentas activas.

## Productos y pérdidas

- `frontend/src/pages/ProductosPage.tsx`
- `frontend/src/pages/PerdidasPage.tsx`
- `frontend/src/components/productos/*`
- `api/app/Http/Controllers/ProductoController.php`
- `api/app/Http/Controllers/PerdidaController.php`

### Atención

- Ya existen mejoras de paginación/rendimiento; preservarlas.
- Pérdida de inventario y penalidad al cliente son dominios distintos.

## Reportes

- `frontend/src/pages/ReportesPage.tsx`
- `frontend/src/components/reportes/*`
- `api/app/Http/Controllers/ReporteController.php`
- `/reportes/*`

### Atención

- No usar Reportes como pantalla de corrección.
- Algunas consultas dependen de configuración SQL permisiva.

## Administración

- `frontend/src/pages/admin/StaffManagementPage.tsx`
- `frontend/src/pages/admin/ConfiguracionPage.tsx`
- `frontend/src/components/staff/*`
- Controladores de usuarios, catálogo y configuración.

### Atención

- Escrituras de tarifas alteran estructura de `ingresos` en producción.
- Borrar usuarios con historia debe continuar bloqueado.

## Reservas

- `frontend/src/pages/ReservasPage.tsx`
- `frontend/src/components/reservas/*`
- `api/app/Http/Controllers/ReservaController.php`
- `/reservas*`

### Atención

- Ocultar de navegación y evitar precarga.
- No borrar implementación.
- Tabla sin uso real al momento del análisis.

