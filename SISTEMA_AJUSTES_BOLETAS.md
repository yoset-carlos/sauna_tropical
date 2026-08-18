# Sistema de Solicitud de Ajustes de Boletas

## Resumen del Flujo

Este sistema permite a las recepcionistas solicitar ajustes en boletas cuando se equivocan al agregar productos a la cuenta de un cliente. Los administradores reciben estas solicitudes y pueden aprobarlas o rechazarlas directamente desde el dashboard.

## Flujo de Trabajo Completo

### 1. Recepcionista Solicita Ajuste

**Ubicación:** `Historial de Boletas` (`/historial-ventas`)

- La recepcionista encuentra la boleta que necesita ajustar
- Hace clic en el botón de "Solicitar Ajuste" (ícono de alerta ⚠️)
- Se abre el modal `SolicitarAjusteModal`
- Completa el formulario:
  - Comprobante: (prellenado automáticamente)
  - Motivo: Descripción del error (ej: "Se agregó un producto equivocado al cliente")
- Envía la solicitud
- El sistema crea un registro en `solicitudes_ajustes` con estado `PENDIENTE`

**Endpoint Backend:**
```
POST /solicitudes-ajuste
Body: {
  ingreso_id: number,
  motivo: string
}
```

### 2. Administrador Revisa Solicitud

**Ubicación:** `Dashboard` (`/`) - Panel derecho "Solicitudes Pendientes"

- El administrador ve las solicitudes pendientes en tiempo real (actualización cada 15 segundos)
- Cada solicitud muestra:
  - Tipo (Entrada/Salida)
  - Monto o información relevante
  - Motivo de la solicitud
  - Solicitante
  - Hora de solicitud
- Dos opciones disponibles:
  - **✓ Aprobar**: Acepta la solicitud
  - **✗ Rechazar**: Rechaza la solicitud (puede agregar motivo opcional)

**Endpoints Backend:**
```
POST /solicitudes-ajuste/{id}/aprobar
POST /solicitudes-ajuste/{id}/rechazar
Body: { motivo_rechazo?: string }
```

### 3. Recepcionista Recibe Notificación

**Ubicación:** `Dashboard` (`/`) - Panel derecho "Mis Solicitudes"

- La recepcionista ve sus solicitudes resueltas (actualización cada 15 segundos)
- Para solicitudes **APROBADAS**:
  - Muestra badge verde "✓ Aprobada"
  - Botón "Hacer Ajuste" que navega automáticamente a la boleta en el historial
  - Al hacer clic, se marca como vista y se abre el modal de ajuste admin
- Para solicitudes **RECHAZADAS**:
  - Muestra badge rojo "✗ Rechazada"
  - Botón "Entendido" para marcar como vista
  - Se limpian de la vista una vez confirmadas

**Endpoints Backend:**
```
GET /solicitudes-ajuste/mis-resueltas
Returns: Array<{
  id: number,
  ingreso_id: number,
  estado: 'APROBADA' | 'RECHAZADA',
  motivo: string,
  comprobante: string,
  ...
}>

POST /solicitudes-ajuste/marcar-vista
Body: { id: number }
```

### 4. Recepcionista Realiza el Ajuste

**Ubicación:** `Historial de Boletas` (navegación automática con parámetro `?highlight={ingreso_id}`)

- Al hacer clic en "Hacer Ajuste" se navega a `/historial-ventas?highlight={ingreso_id}`
- La boleta se localiza automáticamente en el historial
- Si es Admin: Se abre `AjusteAdminModal` permitiendo cambios directos
- Si es Recepcionista: Dado que ya tiene aprobación, también puede usar el modal de ajuste
- Puede modificar:
  - Productos/cantidades
  - Método de pago
  - Monto total
  - Anular la boleta

## Base de Datos

### Tabla: `solicitudes_ajustes`

```sql
- id: INT PRIMARY KEY
- ingreso_id: INT (referencia a ingresos table)
- motivo: TEXT (descripción de por qué se solicita el ajuste)
- solicitante_id: INT (ID del usuario que solicita)
- estado: ENUM('PENDIENTE', 'APROBADA', 'RECHAZADA', 'COMPLETADA')
- resuelto_por: INT (ID del admin que aprobó/rechazó)
- resuelto_at: TIMESTAMP
- motivo_rechazo: TEXT (opcional, cuando se rechaza)
- vista_por_solicitante: BOOLEAN (0/1)
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

## Componentes Frontend

### Dashboard (`DashboardPage.tsx`)

**Estado nuevo:**
```tsx
- isRecepcionista: boolean (determina si el usuario es recepcionista)
- misNotificaciones: Array (solicitudes resueltas del usuario)
```

**Queries:**
```tsx
- useQuery('mis-notificaciones') - Obtiene solicitudes resueltas cada 15s
- refetchNotificaciones() - Forzar actualización manual
```

**Funciones:**
```tsx
- handleAprobarSolicitud(id) - Admin aprueba solicitud
- handleRechazarSolicitud(id) - Admin rechaza solicitud
```

### Historial de Ventas (`HistorialVentasPage.tsx`)

**Características:**
- Detecta parámetro `?highlight={ingreso_id}` en URL
- Busca y abre automáticamente el modal de ajuste para esa boleta
- Limpia el parámetro después de abrir el modal
- Muestra toast de confirmación

### Modales

1. **SolicitarAjusteModal**: Formulario de solicitud para recepcionistas
2. **AjusteAdminModal**: Interfaz completa de ajuste (para admins y recepcionistas aprobadas)
3. **DetalleVentaModal**: Vista de solo lectura de la boleta

## Backend

### Controller: `SolicitudAjusteController.php`

**Métodos:**

1. `store()` - Crear nueva solicitud
   - Valida datos requeridos
   - Verifica que no exista solicitud pendiente para el mismo ingreso
   - Inserta en BD

2. `index()` - Listar solicitudes pendientes (para admin)
   - JOIN con ingresos, clientes, usuarios
   - Solo estado PENDIENTE

3. `approve()` - Aprobar solicitud
   - Actualiza estado a APROBADA
   - Guarda admin que aprobó
   - Marca vista_por_solicitante = 0

4. `reject()` - Rechazar solicitud
   - Actualiza estado a RECHAZADA
   - Guarda motivo de rechazo
   - Marca vista_por_solicitante = 0

5. `getMisResueltas()` - Obtener solicitudes resueltas del usuario
   - Filtra por solicitante_id
   - Estados: APROBADA o RECHAZADA no vista
   - Enriquece con datos de boleta

6. `marcarVista()` - Marcar solicitud como vista
   - Actualiza vista_por_solicitante = 1
   - Limpia de la cola de notificaciones

## Rutas API

```
POST   /solicitudes-ajuste
GET    /solicitudes-ajuste
GET    /solicitudes-ajuste/mis-resueltas
POST   /solicitudes-ajuste/marcar-vista
POST   /solicitudes-ajuste/{id}/aprobar
POST   /solicitudes-ajuste/{id}/rechazar
```

## Permisos y Roles

- **ADMIN/ADMINISTRADOR**: 
  - Ve panel "Solicitudes Pendientes"
  - Puede aprobar/rechazar
  - Puede hacer ajustes directos sin solicitud

- **RECEPCIONISTA**: 
  - Ve panel "Mis Solicitudes"
  - Puede solicitar ajustes
  - Puede hacer ajustes solo cuando están aprobados

- **COCINA**: 
  - No tiene acceso a esta funcionalidad

## Seguridad

- Autenticación requerida vía JWT token
- Validación de permisos en cada endpoint
- Previene múltiples solicitudes pendientes para el mismo ingreso
- Verifica estado PENDIENTE antes de aprobar/rechazar

## UX y Notificaciones

- **Actualización automática**: 
  - Dashboard admin: cada 30s (métricas)
  - Notificaciones recepcionista: cada 15s
  
- **Feedback visual**:
  - Toasts de éxito/error
  - Badges de colores según estado
  - Navegación automática al hacer clic en notificaciones

- **Flujo optimizado**:
  - Un clic desde notificación a boleta lista para editar
  - Marca automáticamente como vista al navegar
  - Actualización reactiva en todos los dashboards

## Casos de Uso Comunes

### Caso 1: Producto Equivocado
1. Recepcionista agregó "Cerveza Corona" en lugar de "Cerveza Pilsen"
2. Solicita ajuste: "Se agregó producto equivocado"
3. Admin aprueba
4. Recepcionista ve notificación y hace clic en "Hacer Ajuste"
5. Sistema abre automáticamente la boleta
6. Recepcionista elimina Corona y agrega Pilsen
7. Guarda cambios

### Caso 2: Cliente Wrong
1. Recepcionista cobró a cliente equivocado
2. Solicita ajuste: "Cargado a cliente incorrecto"
3. Admin rechaza: "Debe anularse y crear nueva boleta"
4. Recepcionista ve rechazo y entiende que debe seguir otro proceso

### Caso 3: Monto Incorrecto
1. Recepcionista aplicó descuento erróneo
2. Solicita ajuste: "Descuento de 10% en lugar de 15%"
3. Admin aprueba
4. Recepcionista ajusta el monto total

## Mejoras Futuras Potenciales

- [ ] Historial completo de solicitudes (no solo no vistas)
- [ ] Notificaciones push en tiempo real (WebSockets)
- [ ] Comentarios/chat entre admin y recepcionista
- [ ] Auditoría detallada de cambios realizados
- [ ] Dashboard de métricas de solicitudes
- [ ] Exportar reporte de ajustes solicitados
