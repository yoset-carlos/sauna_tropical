# 📋 DOCUMENTACIÓN TÉCNICA COMPLETA
## Sistema de Gestión - Sauna Tropical v2.0

---

**Versión:** 2.0  
**Fecha:** Enero 2026  
**Cliente:** Sauna Tropical  
**Ubicación:** Cusco, Perú  

---

# ÍNDICE

1. [Resumen Ejecutivo](#1-resumen-ejecutivo)
2. [Análisis del Sistema Actual](#2-análisis-del-sistema-actual)
3. [Especificaciones de Negocio](#3-especificaciones-de-negocio)
4. [Arquitectura Propuesta](#4-arquitectura-propuesta)
5. [Base de Datos](#5-base-de-datos)
6. [API REST - Especificación OpenAPI](#6-api-rest)
7. [Módulos del Sistema](#7-módulos-del-sistema)
8. [UI/UX Design System](#8-uiux-design-system)
9. [Plan de Migración](#9-plan-de-migración)
10. [Plan de Pruebas](#10-plan-de-pruebas)
11. [Plan de Rollback](#11-plan-de-rollback)
12. [Seguridad](#12-seguridad)
13. [Mantenimiento y Soporte](#13-mantenimiento-y-soporte)

---

# 1. RESUMEN EJECUTIVO

## 1.1 Objetivo del Proyecto

Modernizar el sistema de gestión de ingresos de Sauna Tropical, migrando de una arquitectura PHP monolítica a una aplicación React moderna con API REST, incorporando funcionalidades críticas ausentes y mejorando significativamente la seguridad, usabilidad y capacidad de reportes.

## 1.2 Alcance

| Área | Incluido | Excluido |
|------|----------|----------|
| Gestión de Ingresos | ✅ | |
| Sistema de Reservas | ✅ | |
| Timer de Servicios | ✅ | |
| Control de Caja | ✅ | |
| Reportes Avanzados | ✅ | |
| Facturación Electrónica SUNAT | | ❌ (Fase 2) |
| Multi-local | | ❌ (Fase 2) |
| App Móvil Nativa | | ❌ (PWA incluido) |

## 1.3 Métricas de Éxito

| Métrica | Actual | Objetivo |
|---------|--------|----------|
| Cobertura funcional | 60-65% | 100% |
| Tiempo registro ingreso | ~2 min | <45 seg |
| Errores por cierre | ~15% | <3% |
| Seguridad (escala 1-10) | 4.5 | 8.5 |
| Usabilidad móvil | 0% | 100% |

## 1.4 Cronograma General

| Fase | Duración | Entregable |
|------|----------|------------|
| Fase 1: Fundamentos | 3 semanas | Auth, Layout, Clientes |
| Fase 2: Core | 4 semanas | Ingresos, Productos, Reservas |
| Fase 3: Avanzado | 4 semanas | Timer, Caja, Reportes |
| Fase 4: Pulido | 3 semanas | Responsivo, Testing, Deploy |
| **Total** | **14 semanas** | Sistema completo |

---

# 2. ANÁLISIS DEL SISTEMA ACTUAL

## 2.1 Stack Tecnológico Actual

```
Frontend: HTML + CSS + JavaScript + Bootstrap 4
Backend: PHP 7.x (procedural)
Base de Datos: MySQL 5.7
Servidor: Apache (XAMPP)
```

## 2.2 Estructura de Archivos Actual

```
sauna_tropical/
├── admin/
│   ├── gestion_ingresos.php      # Lista de ingresos
│   ├── ingreso_nuevo.php         # Registro de nuevo ingreso
│   ├── ingreso_detalle.php       # Detalle y gestión de cuenta
│   ├── cierre_ingreso.php        # Cierre y facturación
│   ├── productos.php             # CRUD productos
│   ├── caja.php                  # Registro de caja (básico)
│   └── reportes.php              # Reportes básicos
├── api/
│   ├── buscar_cliente.php        # Búsqueda por DNI
│   ├── guardar_ingreso.php       # Crear ingreso
│   ├── agregar_consumo.php       # Agregar consumo a cuenta
│   ├── cerrar_cuenta.php         # Cerrar y generar boleta
│   └── ...
├── config/
│   └── database.php              # Conexión PDO
└── assets/
    ├── css/
    └── js/
```

## 2.3 Funcionalidades Existentes

### ✅ Funcionando Correctamente

| Funcionalidad | Descripción | Calidad |
|---------------|-------------|---------|
| Búsqueda DNI | Consulta BD local + API Factiliza | ⭐⭐⭐⭐ |
| Registro Ingreso | Personas por categoría + tarifas | ⭐⭐⭐ |
| Gestión Consumos | Agregar/eliminar con control stock | ⭐⭐⭐⭐ |
| Cierre Cuenta | Verificación llaves + boleta | ⭐⭐⭐ |
| Control Stock | Descuento automático al vender | ⭐⭐⭐⭐ |
| Transacciones | beginTransaction/commit/rollBack | ⭐⭐⭐⭐⭐ |

### ❌ Problemas Críticos Identificados

#### 2.3.1 Vulnerabilidad de Seguridad Crítica

**Archivo:** `api/guardar_ingreso.php` (línea ~26)

```php
// ❌ VULNERABLE - El total viene del cliente sin validar
$total_acceso = $_POST['total_acceso'];

// ✅ CORRECTO - Debería recalcular en servidor
$total_acceso = ($cant_ninos * $tarifa_nino) + 
                ($cant_adultos * $tarifa_adulto) + ...;
```

**Impacto:** Un usuario puede modificar el HTML/JavaScript y pagar menos de lo debido.

**Solución:** Siempre recalcular totales en el servidor.

#### 2.3.2 Cierre con Alquileres Pendientes

```php
// ❌ ACTUAL - Permite cerrar aunque haya toallas EN_USO
if ($llaves_devueltas < $llaves_entregadas) {
    // Solo verifica llaves, no alquileres
}

// ✅ PROPUESTO - Verificar también alquileres
$alquileres_pendientes = $pdo->query("
    SELECT COUNT(*) FROM consumos 
    WHERE ingreso_id = ? AND tipo = 'ALQUILER' AND estado = 'EN_USO'
")->fetchColumn();

if ($alquileres_pendientes > 0) {
    throw new Exception("Hay alquileres sin devolver");
}
```

#### 2.3.3 Sin Protección CSRF

```php
// ❌ ACTUAL - Sin token CSRF
<form method="POST" action="guardar.php">

// ✅ PROPUESTO - Con token CSRF
<input type="hidden" name="csrf_token" value="<?= $_SESSION['csrf_token'] ?>">
```

## 2.4 Funcionalidades Ausentes Críticas

| # | Funcionalidad | Impacto en Negocio | Prioridad |
|---|---------------|-------------------|-----------|
| 1 | Sistema de Reservas | Conflictos de horario, pérdida de clientes | 🔴 Alta |
| 2 | Timer de Servicios | Clientes exceden tiempo sin cobro extra | 🔴 Alta |
| 3 | Pagos Mixtos | No pueden dividir entre efectivo y Yape | 🔴 Alta |
| 4 | Apertura/Cierre de Caja | No hay control por turno | 🔴 Alta |
| 5 | Auditoría de Cambios | No se sabe quién modificó qué | 🟡 Media |
| 6 | Pérdidas Variables | Penalidad fija, no ajustable | 🟡 Media |
| 7 | Alertas de Stock | No avisa cuando queda poco | 🟢 Baja |
| 8 | Reportes por Trabajador | No mide productividad | 🟡 Media |

## 2.5 Comparativa: Actual vs Propuesto

| Aspecto | Sistema Actual | Sistema Propuesto |
|---------|---------------|-------------------|
| **Arquitectura** | PHP monolítico | React + API REST |
| **Seguridad** | 45% | 85% |
| **Funcionalidad** | 65% | 100% |
| **Responsivo** | No | Sí (Mobile-first) |
| **Tiempo Real** | No | Sí (Polling/WebSocket) |
| **Auditoría** | No | Sí (completa) |
| **Offline** | No | Parcial (PWA) |

---

# 3. ESPECIFICACIONES DE NEGOCIO

## 3.1 Tarifas de Acceso (Confirmadas)

| Categoría | Precio | Descripción |
|-----------|--------|-------------|
| Niño | S/ 6.00 | Menores de 12 años |
| Adolescente | S/ 8.00 | 12-17 años |
| Adulto | S/ 10.00 | 18-59 años |
| Adulto Mayor | S/ 3.00 | 60+ años |
| Academia | S/ 3.00 | Estudiantes de natación |

## 3.2 Servicios Privados (Confirmados)

| Servicio | Duración | Precio | Cantidad |
|----------|----------|--------|----------|
| Sauna Familiar | 1h 30min | S/ 35.00 | 2 unidades |
| Sauna Pareja | 1h 30min | S/ 35.00 | 1 unidad |
| Jacuzzi | 1h 00min | S/ 25.00 | 1 unidad |

### Extensiones de Tiempo

| Extensión | Precio Adicional |
|-----------|-----------------|
| +30 minutos | S/ 15.00 |
| +1 hora | S/ 25.00 |
| +1h 30min | S/ 35.00 |

## 3.3 Productos de Alquiler

| Producto | Precio | Penalidad por Pérdida |
|----------|--------|----------------------|
| Toalla Grande | S/ 5.00 | Variable (Admin decide) |
| Toalla Pequeña | S/ 3.00 | Variable |
| Bata | S/ 8.00 | Variable |
| Sandalia | S/ 3.00 | Variable |

**Nota:** Las llaves NO tienen numeración individual, solo se cuenta cantidad.

## 3.4 Reglas de Negocio

### 3.4.1 Ingresos

```
1. Un cliente puede tener solo UNA cuenta activa a la vez
2. Las llaves se entregan según número de personas (sugerido: 1 por cada 2 personas)
3. Al agregar personas, se recalcula el total automáticamente
4. Los consumos iniciales son opcionales
5. NO hay descuentos por cliente frecuente (confirmado)
```

### 3.4.2 Alquileres

```
1. Estado inicial: EN_USO
2. Al devolver: DEVUELTO (repone stock, cliente ya pagó)
3. Si se pierde: PERDIDO (no repone stock, se cobra penalidad variable)
4. NO se puede cerrar cuenta con alquileres EN_USO
```

### 3.4.3 Servicios con Timer

```
1. Timer inicia cuando se agrega el servicio
2. Alerta visual a 10 minutos del vencimiento
3. Alerta sonora a 5 minutos del vencimiento
4. Al vencer: Timer parpadea en rojo, notificación push
5. Extensiones disponibles: +30min, +1h, +1h30
6. El tiempo se controla en servidor (no solo cliente)
```

### 3.4.4 Reservas

```
1. Estados: PENDIENTE → CONFIRMADA → EN_USO → COMPLETADA
2. También: CANCELADA, NO_SHOW
3. Adelanto es OPCIONAL
4. Origen: PRESENCIAL, TELEFONO, WHATSAPP, WEB
5. Al llegar cliente: vincular reserva con ingreso
6. Bloqueo automático de horario ocupado
```

### 3.4.5 Caja

```
1. Apertura obligatoria al iniciar turno
2. Monto inicial ingresado manualmente
3. Cierre obligatorio al terminar turno
4. Cuadre: Monto esperado vs Monto real
5. Registrar diferencias (sobrante/faltante)
6. Un usuario no puede operar sin caja abierta
```

### 3.4.6 Pérdidas y Penalidades

```
1. Empleado reporta pérdida
2. Admin recibe solicitud pendiente
3. Admin aprueba y define monto de penalidad
4. Penalidad se agrega a la cuenta del cliente
5. Se registra en auditoría
```

## 3.5 Roles y Permisos

### Rol: RECEPCIONISTA

| Permiso | Descripción |
|---------|-------------|
| `ingresos.crear` | Registrar nuevo ingreso |
| `ingresos.ver` | Ver cuentas activas |
| `ingresos.consumos` | Agregar/quitar consumos |
| `ingresos.cerrar` | Cerrar y cobrar cuenta |
| `reservas.crear` | Crear reserva |
| `reservas.ver` | Ver calendario |
| `caja.operar` | Registrar movimientos |
| `perdidas.solicitar` | Reportar pérdida |

### Rol: ADMINISTRADOR

| Permiso | Descripción |
|---------|-------------|
| `*` (todos) | Acceso completo |
| `ingresos.reabrir` | Reabrir cuenta cerrada |
| `ingresos.anular` | Anular ingreso |
| `caja.ver_todos` | Ver caja de otros turnos |
| `perdidas.aprobar` | Aprobar y definir monto |
| `productos.editar` | Modificar precios/stock |
| `usuarios.gestionar` | CRUD de usuarios |
| `reportes.exportar` | Exportar a PDF/Excel |
| `auditoria.ver` | Ver registro de cambios |
| `config.editar` | Cambiar configuración |

### Rol: SUPERVISOR

Permisos intermedios entre Recepcionista y Administrador.

---

# 4. ARQUITECTURA PROPUESTA

## 4.1 Stack Tecnológico

### Frontend
```
- React 18.2+
- Vite 5.0+ (bundler)
- TypeScript 5.2+
- TailwindCSS 3.3+
- Zustand (estado global)
- React Query / TanStack Query (caché servidor)
- React Hook Form + Zod (formularios)
- React Router DOM 6 (routing)
- Recharts (gráficos)
- date-fns (fechas)
- Lucide React (iconos)
```

### Backend
```
- PHP 8.1+
- Arquitectura REST
- JWT para autenticación
- PDO para base de datos
- Composer para dependencias
```

### Base de Datos
```
- MySQL 8.0+ / MariaDB 10.6+
```

### Infraestructura
```
- Servidor: VPS Linux (Ubuntu 22.04)
- Web Server: Nginx
- SSL: Let's Encrypt
- Backup: Diario automático
```

## 4.2 Diagrama de Arquitectura

```
┌─────────────────────────────────────────────────────────────────────┐
│                           CLIENTE                                   │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│   ┌──────────────┐    ┌──────────────┐    ┌──────────────┐         │
│   │   Desktop    │    │   Tablet     │    │   Mobile     │         │
│   │   Browser    │    │   Browser    │    │   Browser    │         │
│   └──────┬───────┘    └──────┬───────┘    └──────┬───────┘         │
│          │                   │                   │                  │
│          └───────────────────┼───────────────────┘                  │
│                              │                                      │
│                    ┌─────────▼─────────┐                            │
│                    │   React SPA       │                            │
│                    │   (TailwindCSS)   │                            │
│                    └─────────┬─────────┘                            │
│                              │                                      │
└──────────────────────────────┼──────────────────────────────────────┘
                               │ HTTPS
                               │
┌──────────────────────────────┼──────────────────────────────────────┐
│                    SERVIDOR  │                                      │
├──────────────────────────────┼──────────────────────────────────────┤
│                              │                                      │
│                    ┌─────────▼─────────┐                            │
│                    │      Nginx        │                            │
│                    │   (Reverse Proxy) │                            │
│                    └─────────┬─────────┘                            │
│                              │                                      │
│         ┌────────────────────┼────────────────────┐                 │
│         │                    │                    │                 │
│  ┌──────▼──────┐     ┌───────▼───────┐    ┌──────▼──────┐          │
│  │   Static    │     │   PHP API     │    │  WebSocket  │          │
│  │   Files     │     │   (REST)      │    │   (Timer)   │          │
│  │   /dist     │     │   /api        │    │   :3001     │          │
│  └─────────────┘     └───────┬───────┘    └──────┬──────┘          │
│                              │                   │                  │
│                              └─────────┬─────────┘                  │
│                                        │                            │
│                              ┌─────────▼─────────┐                  │
│                              │      MySQL        │                  │
│                              │    (MariaDB)      │                  │
│                              └───────────────────┘                  │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

## 4.3 Estructura del Proyecto

### Frontend (React)

```
sauna-gestion-frontend/
├── public/
│   ├── favicon.ico
│   └── sounds/
│       └── alerta.mp3
├── src/
│   ├── api/                          # Servicios API
│   │   ├── axios.config.ts
│   │   ├── auth.api.ts
│   │   ├── clientes.api.ts
│   │   ├── ingresos.api.ts
│   │   ├── productos.api.ts
│   │   ├── reservas.api.ts
│   │   ├── caja.api.ts
│   │   ├── reportes.api.ts
│   │   └── index.ts
│   │
│   ├── components/
│   │   ├── ui/                       # Componentes base
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Select.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── Toast.tsx
│   │   │   ├── Table.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Badge.tsx
│   │   │   ├── Skeleton.tsx
│   │   │   └── index.ts
│   │   │
│   │   ├── layout/
│   │   │   ├── Header.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   ├── BottomNav.tsx
│   │   │   └── MainLayout.tsx
│   │   │
│   │   ├── forms/
│   │   │   ├── ClienteForm.tsx
│   │   │   ├── IngresoWizard.tsx
│   │   │   ├── ReservaForm.tsx
│   │   │   ├── ProductoForm.tsx
│   │   │   └── EgresoForm.tsx
│   │   │
│   │   └── widgets/
│   │       ├── CuentasActivas.tsx
│   │       ├── ServicioTimer.tsx
│   │       ├── ReservasHoy.tsx
│   │       ├── MetricCard.tsx
│   │       └── AlertaStock.tsx
│   │
│   ├── pages/
│   │   ├── auth/
│   │   │   ├── Login.tsx
│   │   │   └── SeleccionarRol.tsx
│   │   ├── dashboard/
│   │   │   └── Dashboard.tsx
│   │   ├── ingresos/
│   │   │   ├── IngresosLista.tsx
│   │   │   ├── IngresoNuevo.tsx
│   │   │   └── IngresoDetalle.tsx
│   │   ├── reservas/
│   │   │   ├── ReservasLista.tsx
│   │   │   └── CalendarioReservas.tsx
│   │   ├── caja/
│   │   │   └── CajaPanel.tsx
│   │   ├── productos/
│   │   │   └── ProductosLista.tsx
│   │   ├── reportes/
│   │   │   └── ReportesPanel.tsx
│   │   └── config/
│   │       ├── Usuarios.tsx
│   │       ├── Tarifas.tsx
│   │       └── Sistema.tsx
│   │
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useIngresos.ts
│   │   ├── useReservas.ts
│   │   ├── useTimer.ts
│   │   ├── useCaja.ts
│   │   └── useDebounce.ts
│   │
│   ├── store/
│   │   ├── authStore.ts
│   │   ├── cajaStore.ts
│   │   └── notificationStore.ts
│   │
│   ├── types/
│   │   ├── auth.types.ts
│   │   ├── cliente.types.ts
│   │   ├── ingreso.types.ts
│   │   ├── reserva.types.ts
│   │   ├── producto.types.ts
│   │   ├── caja.types.ts
│   │   └── index.ts
│   │
│   ├── utils/
│   │   ├── formatters.ts
│   │   ├── validators.ts
│   │   ├── constants.ts
│   │   └── helpers.ts
│   │
│   ├── styles/
│   │   └── globals.css
│   │
│   ├── App.tsx
│   ├── Router.tsx
│   └── main.tsx
│
├── index.html
├── package.json
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.json
└── .env.example
```

### Backend (PHP API)

```
sauna-gestion-api/
├── public/
│   └── index.php                     # Entry point
│
├── src/
│   ├── Controllers/
│   │   ├── AuthController.php
│   │   ├── ClienteController.php
│   │   ├── IngresoController.php
│   │   ├── ConsumoController.php
│   │   ├── ReservaController.php
│   │   ├── ProductoController.php
│   │   ├── CajaController.php
│   │   ├── ReporteController.php
│   │   └── ConfigController.php
│   │
│   ├── Models/
│   │   ├── Usuario.php
│   │   ├── Cliente.php
│   │   ├── Ingreso.php
│   │   ├── Consumo.php
│   │   ├── Reserva.php
│   │   ├── Producto.php
│   │   ├── SesionCaja.php
│   │   └── Auditoria.php
│   │
│   ├── Middleware/
│   │   ├── AuthMiddleware.php
│   │   ├── CorsMiddleware.php
│   │   ├── RateLimitMiddleware.php
│   │   └── AuditMiddleware.php
│   │
│   ├── Services/
│   │   ├── AuthService.php
│   │   ├── FactilizaService.php
│   │   ├── TimerService.php
│   │   ├── ReporteService.php
│   │   └── NotificacionService.php
│   │
│   ├── Validators/
│   │   ├── IngresoValidator.php
│   │   ├── ReservaValidator.php
│   │   └── ProductoValidator.php
│   │
│   └── Utils/
│       ├── Database.php
│       ├── JWT.php
│       ├── Response.php
│       └── Logger.php
│
├── config/
│   ├── database.php
│   ├── app.php
│   └── cors.php
│
├── routes/
│   └── api.php
│
├── storage/
│   ├── logs/
│   └── backups/
│
├── tests/
│   ├── Unit/
│   └── Integration/
│
├── composer.json
├── .env.example
└── README.md
```

## 4.4 Flujo de Autenticación

```
┌─────────────────────────────────────────────────────────────────┐
│                    FLUJO DE LOGIN                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  1. Usuario ingresa credenciales                                │
│     ┌─────────────┐                                             │
│     │   Login     │                                             │
│     │   Form      │                                             │
│     └──────┬──────┘                                             │
│            │ POST /api/auth/login                               │
│            ▼                                                    │
│  2. Servidor valida y genera JWT                                │
│     ┌─────────────┐                                             │
│     │   API       │ → Verifica usuario/password                 │
│     │   Auth      │ → Genera access_token (15min)               │
│     └──────┬──────┘ → Genera refresh_token (7días)              │
│            │                                                    │
│            ▼                                                    │
│  3. Si usuario tiene múltiples roles                            │
│     ┌─────────────┐                                             │
│     │  Selección  │ → Muestra roles disponibles                 │
│     │    Rol      │ → Usuario elige uno                         │
│     └──────┬──────┘                                             │
│            │ POST /api/auth/select-role                         │
│            ▼                                                    │
│  4. Token almacenado en memoria + httpOnly cookie               │
│     ┌─────────────┐                                             │
│     │   Zustand   │ → access_token en memoria                   │
│     │   Store     │ → refresh_token en cookie httpOnly          │
│     └──────┬──────┘                                             │
│            │                                                    │
│            ▼                                                    │
│  5. Redirección al Dashboard                                    │
│     ┌─────────────┐                                             │
│     │  Dashboard  │                                             │
│     └─────────────┘                                             │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## 4.5 Manejo de Estado

### Zustand Store - Autenticación

```typescript
// src/store/authStore.ts
interface AuthState {
  user: User | null;
  token: string | null;
  rol: Rol | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  
  // Actions
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
  selectRol: (rolId: number) => Promise<void>;
  refreshToken: () => Promise<void>;
}
```

### React Query - Datos del Servidor

```typescript
// Ejemplo: Hook para ingresos activos
export function useIngresosActivos() {
  return useQuery({
    queryKey: ['ingresos', 'activos'],
    queryFn: () => ingresosApi.getActivos(),
    refetchInterval: 30000, // Refrescar cada 30 segundos
    staleTime: 10000,       // Considerar fresco por 10 segundos
  });
}
```
# 5. BASE DE DATOS

## 5.1 Diagrama Entidad-Relación

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│    usuarios     │       │      roles      │       │  usuario_roles  │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK)         │───┐   │ id (PK)         │───┐   │ usuario_id (FK) │
│ username        │   │   │ nombre          │   │   │ rol_id (FK)     │
│ password_hash   │   │   │ permisos (JSON) │   │   │ asignado_por    │
│ nombre_completo │   │   │ activo          │   │   │ created_at      │
│ email           │   └───│                 │   └───│                 │
│ activo          │       └─────────────────┘       └─────────────────┘
│ created_at      │
└────────┬────────┘
         │
         │ 1:N
         ▼
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│  sesiones_caja  │       │    clientes     │       │    productos    │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK)         │       │ id (PK)         │       │ id (PK)         │
│ usuario_id (FK) │       │ dni             │       │ codigo          │
│ monto_inicial   │       │ nombre_completo │       │ nombre          │
│ monto_final     │       │ telefono        │       │ categoria_id    │
│ diferencia      │       │ email           │       │ tipo            │
│ fecha_apertura  │       │ direccion       │       │ precio_venta    │
│ fecha_cierre    │       │ es_academia     │       │ precio_alquiler │
│ estado          │       │ total_visitas   │       │ stock_actual    │
│ notas           │       │ total_gastado   │       │ stock_minimo    │
└─────────────────┘       │ ultima_visita   │       │ activo          │
                          └────────┬────────┘       └────────┬────────┘
                                   │                         │
         ┌─────────────────────────┴─────────────────────────┘
         │
         ▼
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│    ingresos     │       │    consumos     │       │    reservas     │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK)         │───────│ ingreso_id (FK) │       │ id (PK)         │
│ codigo          │       │ producto_id(FK) │       │ codigo          │
│ cliente_id (FK) │       │ tipo            │       │ cliente_id (FK) │
│ reserva_id (FK) │◄──────│ cantidad        │       │ recurso_id (FK) │
│ cant_ninos      │       │ precio_unitario │       │ fecha           │
│ cant_adolesc    │       │ total           │       │ hora_inicio     │
│ cant_adultos    │       │ estado_alquiler │       │ hora_fin        │
│ cant_adultos_m  │       │ hora_inicio     │       │ duracion_min    │
│ cant_academia   │       │ hora_fin_est    │       │ estado          │
│ total_personas  │       │ created_at      │       │ adelanto        │
│ llaves_entreg   │       └─────────────────┘       │ adelanto_metodo │
│ llaves_devuelt  │                                 │ ingreso_id (FK) │
│ subtotal_acceso │                                 │ origen          │
│ subtotal_consum │       ┌─────────────────┐       │ notas           │
│ total           │       │    recursos     │       │ created_at      │
│ fecha_ingreso   │       ├─────────────────┤       └─────────────────┘
│ fecha_salida    │       │ id (PK)         │
│ estado          │       │ codigo          │
│ metodo_pago     │       │ nombre          │
│ monto_efectivo  │       │ tipo            │
│ monto_yape      │       │ capacidad_max   │
│ usuario_id (FK) │       │ duracion_def    │
│ sesion_caja_id  │       │ precio          │
└─────────────────┘       │ activo          │
                          └─────────────────┘
         │
         ▼
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│     boletas     │       │ movimientos_caja│       │    auditoria    │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK)         │       │ id (PK)         │       │ id (PK)         │
│ numero          │       │ sesion_id (FK)  │       │ tabla           │
│ serie           │       │ tipo            │       │ registro_id     │
│ ingreso_id (FK) │       │ concepto        │       │ accion          │
│ cliente_nombre  │       │ monto           │       │ datos_anteriores│
│ cliente_dni     │       │ metodo_pago     │       │ datos_nuevos    │
│ subtotal        │       │ referencia_id   │       │ usuario_id (FK) │
│ descuento       │       │ referencia_tipo │       │ ip_address      │
│ total           │       │ categoria       │       │ user_agent      │
│ metodo_pago     │       │ notas           │       │ created_at      │
│ monto_efectivo  │       │ created_at      │       └─────────────────┘
│ monto_yape      │       └─────────────────┘
│ created_at      │
│ anulada         │       ┌─────────────────┐
│ anulada_por     │       │solicitudes_perd │
│ anulada_at      │       ├─────────────────┤
└─────────────────┘       │ id (PK)         │
                          │ consumo_id (FK) │
                          │ solicitado_por  │
                          │ motivo          │
                          │ monto_sugerido  │
                          │ estado          │
                          │ aprobado_por    │
                          │ monto_aprobado  │
                          │ created_at      │
                          │ resuelto_at     │
                          └─────────────────┘
```

## 5.2 Scripts de Creación

### 5.2.1 Tabla: usuarios

```sql
CREATE TABLE usuarios (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    nombre_completo VARCHAR(100) NOT NULL,
    email VARCHAR(100),
    telefono VARCHAR(20),
    activo BOOLEAN DEFAULT TRUE,
    ultimo_login DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_username (username),
    INDEX idx_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 5.2.2 Tabla: roles

```sql
CREATE TABLE roles (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(50) NOT NULL UNIQUE,
    descripcion VARCHAR(255),
    permisos JSON NOT NULL COMMENT 'Array de permisos en formato JSON',
    es_admin BOOLEAN DEFAULT FALSE,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_nombre (nombre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Datos iniciales
INSERT INTO roles (nombre, descripcion, permisos, es_admin) VALUES
('ADMINISTRADOR', 'Acceso completo al sistema', '["*"]', TRUE),
('SUPERVISOR', 'Supervisión y reportes', '["ingresos.*", "reservas.*", "caja.*", "reportes.ver", "productos.ver"]', FALSE),
('RECEPCIONISTA', 'Operaciones diarias', '["ingresos.crear", "ingresos.ver", "ingresos.consumos", "ingresos.cerrar", "reservas.crear", "reservas.ver", "caja.operar", "perdidas.solicitar"]', FALSE);
```

### 5.2.3 Tabla: usuario_roles

```sql
CREATE TABLE usuario_roles (
    id INT PRIMARY KEY AUTO_INCREMENT,
    usuario_id INT NOT NULL,
    rol_id INT NOT NULL,
    asignado_por INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (rol_id) REFERENCES roles(id) ON DELETE CASCADE,
    FOREIGN KEY (asignado_por) REFERENCES usuarios(id) ON DELETE SET NULL,
    
    UNIQUE KEY uk_usuario_rol (usuario_id, rol_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 5.2.4 Tabla: clientes

```sql
CREATE TABLE clientes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    dni VARCHAR(20) UNIQUE,
    nombre_completo VARCHAR(150) NOT NULL,
    telefono VARCHAR(20),
    email VARCHAR(100),
    direccion VARCHAR(255),
    es_academia BOOLEAN DEFAULT FALSE,
    total_visitas INT DEFAULT 0,
    total_gastado DECIMAL(10,2) DEFAULT 0.00,
    ultima_visita DATE,
    notas TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_dni (dni),
    INDEX idx_nombre (nombre_completo),
    INDEX idx_telefono (telefono),
    FULLTEXT idx_busqueda (nombre_completo, dni, telefono)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 5.2.5 Tabla: categorias_producto

```sql
CREATE TABLE categorias_producto (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(50) NOT NULL,
    descripcion VARCHAR(255),
    orden INT DEFAULT 0,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Datos iniciales
INSERT INTO categorias_producto (nombre, orden) VALUES
('Bebidas', 1),
('Snacks', 2),
('Servicios', 3),
('Alquiler', 4);
```

### 5.2.6 Tabla: productos

```sql
CREATE TABLE productos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    nombre VARCHAR(100) NOT NULL,
    categoria_id INT,
    tipo ENUM('VENTA', 'ALQUILER', 'SERVICIO') NOT NULL,
    descripcion TEXT,
    precio_venta DECIMAL(10,2) DEFAULT 0.00,
    precio_alquiler DECIMAL(10,2) DEFAULT 0.00,
    costo DECIMAL(10,2) DEFAULT 0.00,
    stock_actual INT DEFAULT 0,
    stock_minimo INT DEFAULT 3,
    duracion_minutos INT DEFAULT NULL COMMENT 'Para servicios con tiempo',
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (categoria_id) REFERENCES categorias_producto(id) ON DELETE SET NULL,
    
    INDEX idx_codigo (codigo),
    INDEX idx_tipo (tipo),
    INDEX idx_categoria (categoria_id),
    INDEX idx_stock_bajo (stock_actual, stock_minimo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 5.2.7 Tabla: recursos (Saunas, Jacuzzi)

```sql
CREATE TABLE recursos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    nombre VARCHAR(100) NOT NULL,
    tipo ENUM('SAUNA_FAMILIAR', 'SAUNA_PAREJA', 'JACUZZI') NOT NULL,
    capacidad_maxima INT DEFAULT 6,
    duracion_default INT DEFAULT 90 COMMENT 'Minutos',
    precio DECIMAL(10,2) NOT NULL,
    descripcion TEXT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_tipo (tipo),
    INDEX idx_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Datos iniciales
INSERT INTO recursos (codigo, nombre, tipo, duracion_default, precio) VALUES
('SF01', 'Sauna Familiar 1', 'SAUNA_FAMILIAR', 90, 35.00),
('SF02', 'Sauna Familiar 2', 'SAUNA_FAMILIAR', 90, 35.00),
('SP01', 'Sauna Pareja', 'SAUNA_PAREJA', 90, 35.00),
('JC01', 'Jacuzzi', 'JACUZZI', 60, 25.00);
```

### 5.2.8 Tabla: tarifas

```sql
CREATE TABLE tarifas (
    id INT PRIMARY KEY AUTO_INCREMENT,
    categoria VARCHAR(50) NOT NULL UNIQUE,
    descripcion VARCHAR(255),
    precio DECIMAL(10,2) NOT NULL,
    edad_minima INT,
    edad_maxima INT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Datos iniciales
INSERT INTO tarifas (categoria, descripcion, precio, edad_minima, edad_maxima) VALUES
('NINO', 'Niños menores de 12 años', 6.00, 0, 11),
('ADOLESCENTE', 'Adolescentes de 12 a 17 años', 8.00, 12, 17),
('ADULTO', 'Adultos de 18 a 59 años', 10.00, 18, 59),
('ADULTO_MAYOR', 'Adultos mayores de 60 años', 3.00, 60, NULL),
('ACADEMIA', 'Estudiantes de academia', 3.00, NULL, NULL);
```

### 5.2.9 Tabla: sesiones_caja

```sql
CREATE TABLE sesiones_caja (
    id INT PRIMARY KEY AUTO_INCREMENT,
    usuario_id INT NOT NULL,
    monto_inicial DECIMAL(10,2) NOT NULL,
    monto_final DECIMAL(10,2),
    total_ingresos_efectivo DECIMAL(10,2) DEFAULT 0.00,
    total_ingresos_yape DECIMAL(10,2) DEFAULT 0.00,
    total_egresos DECIMAL(10,2) DEFAULT 0.00,
    diferencia DECIMAL(10,2),
    fecha_apertura DATETIME NOT NULL,
    fecha_cierre DATETIME,
    estado ENUM('ABIERTA', 'CERRADA') DEFAULT 'ABIERTA',
    notas TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    
    INDEX idx_usuario (usuario_id),
    INDEX idx_estado (estado),
    INDEX idx_fecha (fecha_apertura)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 5.2.10 Tabla: ingresos

```sql
CREATE TABLE ingresos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    cliente_id INT,
    reserva_id INT,
    
    -- Cantidades por categoría
    cantidad_ninos INT DEFAULT 0,
    cantidad_adolescentes INT DEFAULT 0,
    cantidad_adultos INT DEFAULT 0,
    cantidad_adultos_mayores INT DEFAULT 0,
    cantidad_academia INT DEFAULT 0,
    total_personas INT GENERATED ALWAYS AS (
        cantidad_ninos + cantidad_adolescentes + cantidad_adultos + 
        cantidad_adultos_mayores + cantidad_academia
    ) STORED,
    
    -- Llaves
    llaves_entregadas INT DEFAULT 0,
    llaves_devueltas INT DEFAULT 0,
    
    -- Totales
    subtotal_acceso DECIMAL(10,2) DEFAULT 0.00,
    subtotal_consumos DECIMAL(10,2) DEFAULT 0.00,
    subtotal_servicios DECIMAL(10,2) DEFAULT 0.00,
    descuento DECIMAL(10,2) DEFAULT 0.00,
    penalidad DECIMAL(10,2) DEFAULT 0.00,
    total DECIMAL(10,2) GENERATED ALWAYS AS (
        subtotal_acceso + subtotal_consumos + subtotal_servicios - descuento + penalidad
    ) STORED,
    
    -- Fechas
    fecha_ingreso DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_salida DATETIME,
    
    -- Estado y pago
    estado ENUM('ACTIVO', 'PENDIENTE_PAGO', 'CERRADO', 'ANULADO') DEFAULT 'ACTIVO',
    metodo_pago ENUM('EFECTIVO', 'YAPE', 'MIXTO'),
    monto_efectivo DECIMAL(10,2),
    monto_yape DECIMAL(10,2),
    
    -- Referencias
    usuario_id INT NOT NULL,
    sesion_caja_id INT,
    
    -- Auditoría
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE SET NULL,
    FOREIGN KEY (reserva_id) REFERENCES reservas(id) ON DELETE SET NULL,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    FOREIGN KEY (sesion_caja_id) REFERENCES sesiones_caja(id),
    
    INDEX idx_codigo (codigo),
    INDEX idx_cliente (cliente_id),
    INDEX idx_estado (estado),
    INDEX idx_fecha (fecha_ingreso),
    INDEX idx_sesion (sesion_caja_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 5.2.11 Tabla: consumos

```sql
CREATE TABLE consumos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    ingreso_id INT NOT NULL,
    producto_id INT NOT NULL,
    tipo ENUM('VENTA', 'ALQUILER', 'SERVICIO') NOT NULL,
    cantidad INT NOT NULL DEFAULT 1,
    precio_unitario DECIMAL(10,2) NOT NULL,
    total DECIMAL(10,2) GENERATED ALWAYS AS (cantidad * precio_unitario) STORED,
    
    -- Para alquileres
    estado_alquiler ENUM('EN_USO', 'DEVUELTO', 'PERDIDO'),
    
    -- Para servicios con tiempo
    hora_inicio DATETIME,
    hora_fin_estimada DATETIME,
    hora_fin_real DATETIME,
    extensiones INT DEFAULT 0,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (ingreso_id) REFERENCES ingresos(id) ON DELETE CASCADE,
    FOREIGN KEY (producto_id) REFERENCES productos(id),
    
    INDEX idx_ingreso (ingreso_id),
    INDEX idx_producto (producto_id),
    INDEX idx_tipo (tipo),
    INDEX idx_alquiler_pendiente (estado_alquiler)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 5.2.12 Tabla: reservas

```sql
CREATE TABLE reservas (
    id INT PRIMARY KEY AUTO_INCREMENT,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    
    -- Cliente (puede ser temporal)
    cliente_id INT,
    nombre_temporal VARCHAR(150),
    telefono_contacto VARCHAR(20),
    
    -- Recurso y tiempo
    recurso_id INT NOT NULL,
    fecha DATE NOT NULL,
    hora_inicio TIME NOT NULL,
    hora_fin TIME NOT NULL,
    duracion_minutos INT NOT NULL DEFAULT 90,
    
    -- Estado
    estado ENUM('PENDIENTE', 'CONFIRMADA', 'EN_USO', 'COMPLETADA', 'CANCELADA', 'NO_SHOW') DEFAULT 'PENDIENTE',
    
    -- Pago
    precio_total DECIMAL(10,2) NOT NULL,
    adelanto DECIMAL(10,2) DEFAULT 0.00,
    adelanto_metodo ENUM('EFECTIVO', 'YAPE'),
    
    -- Vinculación
    ingreso_id INT,
    
    -- Metadata
    origen ENUM('PRESENCIAL', 'TELEFONO', 'WHATSAPP', 'WEB') DEFAULT 'PRESENCIAL',
    notas TEXT,
    
    -- Auditoría
    creado_por INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE SET NULL,
    FOREIGN KEY (recurso_id) REFERENCES recursos(id),
    FOREIGN KEY (ingreso_id) REFERENCES ingresos(id) ON DELETE SET NULL,
    FOREIGN KEY (creado_por) REFERENCES usuarios(id),
    
    INDEX idx_codigo (codigo),
    INDEX idx_fecha (fecha),
    INDEX idx_recurso_fecha (recurso_id, fecha),
    INDEX idx_estado (estado),
    INDEX idx_cliente (cliente_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 5.2.13 Tabla: servicios_activos (Timer)

```sql
CREATE TABLE servicios_activos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    consumo_id INT NOT NULL UNIQUE,
    recurso_id INT NOT NULL,
    ingreso_id INT NOT NULL,
    
    hora_inicio DATETIME NOT NULL,
    hora_fin_estimada DATETIME NOT NULL,
    duracion_original INT NOT NULL,
    extensiones_minutos INT DEFAULT 0,
    
    estado ENUM('EN_CURSO', 'POR_VENCER', 'VENCIDO', 'FINALIZADO') DEFAULT 'EN_CURSO',
    
    notificacion_10min BOOLEAN DEFAULT FALSE,
    notificacion_5min BOOLEAN DEFAULT FALSE,
    notificacion_vencido BOOLEAN DEFAULT FALSE,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (consumo_id) REFERENCES consumos(id) ON DELETE CASCADE,
    FOREIGN KEY (recurso_id) REFERENCES recursos(id),
    FOREIGN KEY (ingreso_id) REFERENCES ingresos(id) ON DELETE CASCADE,
    
    INDEX idx_estado (estado),
    INDEX idx_hora_fin (hora_fin_estimada),
    INDEX idx_recurso (recurso_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 5.2.14 Tabla: movimientos_caja

```sql
CREATE TABLE movimientos_caja (
    id INT PRIMARY KEY AUTO_INCREMENT,
    sesion_caja_id INT NOT NULL,
    tipo ENUM('INGRESO', 'EGRESO') NOT NULL,
    concepto VARCHAR(255) NOT NULL,
    monto DECIMAL(10,2) NOT NULL,
    metodo_pago ENUM('EFECTIVO', 'YAPE'),
    
    -- Referencia (puede ser ingreso, reserva, etc.)
    referencia_tipo ENUM('INGRESO', 'RESERVA', 'EGRESO_MANUAL'),
    referencia_id INT,
    
    -- Para egresos
    categoria_egreso ENUM('COMPRAS', 'TRANSPORTE', 'SERVICIOS', 'MANTENIMIENTO', 'OTROS'),
    
    notas TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (sesion_caja_id) REFERENCES sesiones_caja(id),
    
    INDEX idx_sesion (sesion_caja_id),
    INDEX idx_tipo (tipo),
    INDEX idx_fecha (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 5.2.15 Tabla: boletas

```sql
CREATE TABLE boletas (
    id INT PRIMARY KEY AUTO_INCREMENT,
    serie VARCHAR(4) NOT NULL DEFAULT 'B001',
    numero INT NOT NULL,
    
    ingreso_id INT NOT NULL,
    
    -- Datos del cliente (copiados para historial)
    cliente_nombre VARCHAR(150),
    cliente_dni VARCHAR(20),
    cliente_direccion VARCHAR(255),
    
    -- Montos
    subtotal DECIMAL(10,2) NOT NULL,
    descuento DECIMAL(10,2) DEFAULT 0.00,
    total DECIMAL(10,2) NOT NULL,
    
    -- Pago
    metodo_pago ENUM('EFECTIVO', 'YAPE', 'MIXTO') NOT NULL,
    monto_efectivo DECIMAL(10,2),
    monto_yape DECIMAL(10,2),
    
    -- Estado
    anulada BOOLEAN DEFAULT FALSE,
    anulada_por INT,
    anulada_at DATETIME,
    motivo_anulacion VARCHAR(255),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (ingreso_id) REFERENCES ingresos(id),
    FOREIGN KEY (anulada_por) REFERENCES usuarios(id),
    
    UNIQUE KEY uk_serie_numero (serie, numero),
    INDEX idx_ingreso (ingreso_id),
    INDEX idx_fecha (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 5.2.16 Tabla: solicitudes_perdida

```sql
CREATE TABLE solicitudes_perdida (
    id INT PRIMARY KEY AUTO_INCREMENT,
    consumo_id INT NOT NULL,
    
    solicitado_por INT NOT NULL,
    motivo TEXT NOT NULL,
    monto_sugerido DECIMAL(10,2),
    
    estado ENUM('PENDIENTE', 'APROBADA', 'RECHAZADA') DEFAULT 'PENDIENTE',
    
    aprobado_por INT,
    monto_aprobado DECIMAL(10,2),
    notas_resolucion TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resuelto_at DATETIME,
    
    FOREIGN KEY (consumo_id) REFERENCES consumos(id),
    FOREIGN KEY (solicitado_por) REFERENCES usuarios(id),
    FOREIGN KEY (aprobado_por) REFERENCES usuarios(id),
    
    INDEX idx_estado (estado),
    INDEX idx_fecha (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 5.2.17 Tabla: auditoria

```sql
CREATE TABLE auditoria (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    tabla VARCHAR(50) NOT NULL,
    registro_id INT NOT NULL,
    accion ENUM('INSERT', 'UPDATE', 'DELETE') NOT NULL,
    datos_anteriores JSON,
    datos_nuevos JSON,
    campos_modificados JSON,
    usuario_id INT,
    ip_address VARCHAR(45),
    user_agent VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_tabla_registro (tabla, registro_id),
    INDEX idx_usuario (usuario_id),
    INDEX idx_fecha (created_at),
    INDEX idx_accion (accion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 5.2.18 Tabla: configuracion_sistema

```sql
CREATE TABLE configuracion_sistema (
    id INT PRIMARY KEY AUTO_INCREMENT,
    clave VARCHAR(50) NOT NULL UNIQUE,
    valor TEXT NOT NULL,
    tipo ENUM('STRING', 'NUMBER', 'BOOLEAN', 'JSON') DEFAULT 'STRING',
    descripcion VARCHAR(255),
    grupo VARCHAR(50),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by INT,
    
    FOREIGN KEY (updated_by) REFERENCES usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Configuración inicial
INSERT INTO configuracion_sistema (clave, valor, tipo, descripcion, grupo) VALUES
('nombre_negocio', 'Sauna Tropical', 'STRING', 'Nombre del negocio', 'general'),
('direccion', 'Cusco, Perú', 'STRING', 'Dirección del local', 'general'),
('telefono', '084-123456', 'STRING', 'Teléfono de contacto', 'general'),
('ruc', '10123456789', 'STRING', 'RUC del negocio', 'facturacion'),
('serie_boleta', 'B001', 'STRING', 'Serie de boletas', 'facturacion'),
('penalidad_llave', '20.00', 'NUMBER', 'Penalidad por llave perdida', 'penalidades'),
('alerta_stock_minimo', '3', 'NUMBER', 'Cantidad para alerta de stock bajo', 'inventario'),
('tiempo_alerta_servicio', '10', 'NUMBER', 'Minutos antes para alerta de servicio', 'servicios'),
('permitir_cierre_sin_caja', 'false', 'BOOLEAN', 'Permitir cerrar cuenta sin caja abierta', 'caja');
```

## 5.3 Vistas Útiles

### Vista: Cuentas Activas

```sql
CREATE VIEW v_cuentas_activas AS
SELECT 
    i.id,
    i.codigo,
    i.cliente_id,
    c.nombre_completo as cliente_nombre,
    c.dni as cliente_dni,
    c.telefono as cliente_telefono,
    i.total_personas,
    i.llaves_entregadas,
    i.llaves_devueltas,
    i.subtotal_acceso,
    i.subtotal_consumos,
    i.total,
    i.fecha_ingreso,
    TIMESTAMPDIFF(MINUTE, i.fecha_ingreso, NOW()) as minutos_transcurridos,
    (SELECT COUNT(*) FROM consumos co WHERE co.ingreso_id = i.id AND co.estado_alquiler = 'EN_USO') as alquileres_pendientes,
    (SELECT COUNT(*) FROM servicios_activos sa WHERE sa.ingreso_id = i.id AND sa.estado IN ('EN_CURSO', 'POR_VENCER', 'VENCIDO')) as servicios_activos
FROM ingresos i
LEFT JOIN clientes c ON i.cliente_id = c.id
WHERE i.estado = 'ACTIVO'
ORDER BY i.fecha_ingreso DESC;
```

### Vista: Servicios por Vencer

```sql
CREATE VIEW v_servicios_por_vencer AS
SELECT 
    sa.id,
    sa.consumo_id,
    sa.recurso_id,
    r.nombre as recurso_nombre,
    sa.ingreso_id,
    i.codigo as ingreso_codigo,
    c.nombre_completo as cliente_nombre,
    sa.hora_inicio,
    sa.hora_fin_estimada,
    TIMESTAMPDIFF(SECOND, NOW(), sa.hora_fin_estimada) as segundos_restantes,
    sa.estado,
    sa.extensiones_minutos
FROM servicios_activos sa
JOIN recursos r ON sa.recurso_id = r.id
JOIN ingresos i ON sa.ingreso_id = i.id
LEFT JOIN clientes c ON i.cliente_id = c.id
WHERE sa.estado IN ('EN_CURSO', 'POR_VENCER', 'VENCIDO')
ORDER BY sa.hora_fin_estimada ASC;
```

### Vista: Reservas de Hoy

```sql
CREATE VIEW v_reservas_hoy AS
SELECT 
    r.id,
    r.codigo,
    r.cliente_id,
    COALESCE(c.nombre_completo, r.nombre_temporal) as cliente_nombre,
    COALESCE(c.telefono, r.telefono_contacto) as cliente_telefono,
    r.recurso_id,
    rec.nombre as recurso_nombre,
    r.hora_inicio,
    r.hora_fin,
    r.duracion_minutos,
    r.estado,
    r.adelanto,
    r.precio_total,
    r.ingreso_id,
    r.notas
FROM reservas r
LEFT JOIN clientes c ON r.cliente_id = c.id
JOIN recursos rec ON r.recurso_id = rec.id
WHERE r.fecha = CURDATE()
ORDER BY r.hora_inicio ASC;
```

## 5.4 Triggers de Auditoría

```sql
DELIMITER //

-- Trigger para auditoría de ingresos
CREATE TRIGGER tr_ingresos_audit_update
AFTER UPDATE ON ingresos
FOR EACH ROW
BEGIN
    INSERT INTO auditoria (tabla, registro_id, accion, datos_anteriores, datos_nuevos, usuario_id)
    VALUES (
        'ingresos',
        NEW.id,
        'UPDATE',
        JSON_OBJECT(
            'estado', OLD.estado,
            'total', OLD.total,
            'llaves_devueltas', OLD.llaves_devueltas
        ),
        JSON_OBJECT(
            'estado', NEW.estado,
            'total', NEW.total,
            'llaves_devueltas', NEW.llaves_devueltas
        ),
        @current_user_id
    );
END//

-- Trigger para actualizar estadísticas de cliente
CREATE TRIGGER tr_ingreso_cerrado
AFTER UPDATE ON ingresos
FOR EACH ROW
BEGIN
    IF NEW.estado = 'CERRADO' AND OLD.estado != 'CERRADO' THEN
        UPDATE clientes 
        SET 
            total_visitas = total_visitas + 1,
            total_gastado = total_gastado + NEW.total,
            ultima_visita = CURDATE()
        WHERE id = NEW.cliente_id;
    END IF;
END//

-- Trigger para control de stock
CREATE TRIGGER tr_consumo_insert
AFTER INSERT ON consumos
FOR EACH ROW
BEGIN
    IF NEW.tipo = 'VENTA' THEN
        UPDATE productos 
        SET stock_actual = stock_actual - NEW.cantidad
        WHERE id = NEW.producto_id;
    END IF;
END//

CREATE TRIGGER tr_consumo_delete
AFTER DELETE ON consumos
FOR EACH ROW
BEGIN
    IF OLD.tipo = 'VENTA' THEN
        UPDATE productos 
        SET stock_actual = stock_actual + OLD.cantidad
        WHERE id = OLD.producto_id;
    END IF;
END//

DELIMITER ;
```

---

# 6. API REST

## 6.1 Especificación General

### Base URL
```
https://api.saunatropical.com/v1
```

### Headers Requeridos
```http
Content-Type: application/json
Authorization: Bearer {access_token}
```

### Formato de Respuesta Estándar

**Éxito:**
```json
{
    "success": true,
    "data": { ... },
    "meta": {
        "timestamp": "2026-01-22T10:30:00Z",
        "requestId": "abc123"
    }
}
```

**Error:**
```json
{
    "success": false,
    "error": {
        "code": "VALIDATION_ERROR",
        "message": "Los datos proporcionados no son válidos",
        "details": [
            {
                "field": "cantidad_adultos",
                "message": "Debe ser mayor a 0"
            }
        ]
    },
    "meta": {
        "timestamp": "2026-01-22T10:30:00Z",
        "requestId": "abc123"
    }
}
```

### Códigos de Error

| Código | HTTP | Descripción |
|--------|------|-------------|
| `UNAUTHORIZED` | 401 | Token inválido o expirado |
| `FORBIDDEN` | 403 | Sin permisos para esta acción |
| `NOT_FOUND` | 404 | Recurso no encontrado |
| `VALIDATION_ERROR` | 422 | Datos inválidos |
| `BUSINESS_RULE_ERROR` | 400 | Violación de regla de negocio |
| `SERVER_ERROR` | 500 | Error interno del servidor |

## 6.2 Endpoints de Autenticación

### POST /auth/login
```yaml
description: Iniciar sesión
requestBody:
  content:
    application/json:
      schema:
        type: object
        required: [username, password]
        properties:
          username:
            type: string
            example: "maria.garcia"
          password:
            type: string
            format: password
responses:
  200:
    description: Login exitoso
    content:
      application/json:
        example:
          success: true
          data:
            user:
              id: 1
              username: "maria.garcia"
              nombre_completo: "María García"
            roles:
              - id: 3
                nombre: "RECEPCIONISTA"
              - id: 2
                nombre: "SUPERVISOR"
            access_token: "eyJhbGciOiJIUzI1..."
            expires_in: 900
            requires_role_selection: true
  401:
    description: Credenciales inválidas
```

### POST /auth/select-role
```yaml
description: Seleccionar rol para la sesión
requestBody:
  content:
    application/json:
      schema:
        type: object
        required: [rol_id]
        properties:
          rol_id:
            type: integer
            example: 3
responses:
  200:
    description: Rol seleccionado
    content:
      application/json:
        example:
          success: true
          data:
            access_token: "eyJhbGciOiJIUzI1..."
            rol:
              id: 3
              nombre: "RECEPCIONISTA"
              permisos: ["ingresos.crear", "ingresos.ver", ...]
```

### POST /auth/refresh
```yaml
description: Refrescar token de acceso
responses:
  200:
    description: Token refrescado
```

### POST /auth/logout
```yaml
description: Cerrar sesión
responses:
  200:
    description: Sesión cerrada
```

## 6.3 Endpoints de Clientes

### GET /clientes/buscar
```yaml
description: Buscar cliente por DNI o nombre
parameters:
  - name: q
    in: query
    required: true
    schema:
      type: string
    description: DNI o nombre a buscar
  - name: limit
    in: query
    schema:
      type: integer
      default: 10
responses:
  200:
    content:
      application/json:
        example:
          success: true
          data:
            clientes:
              - id: 1
                dni: "12345678"
                nombre_completo: "Juan Pérez García"
                telefono: "987654321"
                total_visitas: 12
                ultima_visita: "2026-01-17"
            fuente: "local" # o "factiliza"
```

### POST /clientes
```yaml
description: Crear nuevo cliente
requestBody:
  content:
    application/json:
      schema:
        type: object
        required: [nombre_completo]
        properties:
          dni:
            type: string
            maxLength: 20
          nombre_completo:
            type: string
            maxLength: 150
          telefono:
            type: string
          email:
            type: string
            format: email
          direccion:
            type: string
          es_academia:
            type: boolean
            default: false
responses:
  201:
    description: Cliente creado
```

## 6.4 Endpoints de Ingresos

### GET /ingresos/activos
```yaml
description: Listar cuentas activas
responses:
  200:
    content:
      application/json:
        example:
          success: true
          data:
            - id: 1
              codigo: "ING-2024-001234"
              cliente:
                id: 1
                nombre_completo: "Juan Pérez"
                telefono: "987654321"
              total_personas: 3
              llaves_entregadas: 2
              llaves_devueltas: 0
              total: 45.00
              fecha_ingreso: "2026-01-22T09:15:00Z"
              minutos_transcurridos: 105
              alquileres_pendientes: 1
              servicios_activos: 1
```

### POST /ingresos
```yaml
description: Registrar nuevo ingreso
requestBody:
  content:
    application/json:
      schema:
        type: object
        properties:
          cliente_id:
            type: integer
          reserva_id:
            type: integer
          cantidad_ninos:
            type: integer
            minimum: 0
            default: 0
          cantidad_adolescentes:
            type: integer
            minimum: 0
            default: 0
          cantidad_adultos:
            type: integer
            minimum: 0
            default: 0
          cantidad_adultos_mayores:
            type: integer
            minimum: 0
            default: 0
          cantidad_academia:
            type: integer
            minimum: 0
            default: 0
          llaves_entregadas:
            type: integer
            minimum: 0
            default: 0
responses:
  201:
    description: Ingreso creado
    content:
      application/json:
        example:
          success: true
          data:
            id: 123
            codigo: "ING-2024-001237"
            subtotal_acceso: 26.00
            total: 26.00
```

### GET /ingresos/{id}
```yaml
description: Obtener detalle de ingreso
parameters:
  - name: id
    in: path
    required: true
    schema:
      type: integer
responses:
  200:
    description: Detalle del ingreso con consumos
```

### POST /ingresos/{id}/consumos
```yaml
description: Agregar consumo a un ingreso
parameters:
  - name: id
    in: path
    required: true
    schema:
      type: integer
requestBody:
  content:
    application/json:
      schema:
        type: object
        required: [producto_id, cantidad]
        properties:
          producto_id:
            type: integer
          cantidad:
            type: integer
            minimum: 1
responses:
  201:
    description: Consumo agregado
```

### DELETE /ingresos/{id}/consumos/{consumoId}
```yaml
description: Eliminar consumo
responses:
  200:
    description: Consumo eliminado y stock restaurado
```

### PATCH /ingresos/{id}/consumos/{consumoId}/devolver
```yaml
description: Marcar alquiler como devuelto
responses:
  200:
    description: Alquiler marcado como devuelto
```

### POST /ingresos/{id}/cerrar
```yaml
description: Cerrar cuenta y generar boleta
requestBody:
  content:
    application/json:
      schema:
        type: object
        required: [llaves_devueltas, metodo_pago]
        properties:
          llaves_devueltas:
            type: integer
          metodo_pago:
            type: string
            enum: [EFECTIVO, YAPE, MIXTO]
          monto_efectivo:
            type: number
            description: Requerido si metodo_pago es MIXTO
          monto_yape:
            type: number
            description: Requerido si metodo_pago es MIXTO
responses:
  200:
    description: Cuenta cerrada
    content:
      application/json:
        example:
          success: true
          data:
            ingreso:
              id: 123
              estado: "CERRADO"
              total: 83.00
            boleta:
              id: 456
              serie: "B001"
              numero: 1234
```

### POST /ingresos/{id}/reabrir
```yaml
description: Reabrir cuenta cerrada (solo admin)
security:
  - requiere: ["ingresos.reabrir"]
responses:
  200:
    description: Cuenta reabierta
```

## 6.5 Endpoints de Reservas

### GET /reservas
```yaml
description: Listar reservas con filtros
parameters:
  - name: fecha
    in: query
    schema:
      type: string
      format: date
  - name: recurso_id
    in: query
    schema:
      type: integer
  - name: estado
    in: query
    schema:
      type: string
      enum: [PENDIENTE, CONFIRMADA, EN_USO, COMPLETADA, CANCELADA, NO_SHOW]
responses:
  200:
    description: Lista de reservas
```

### GET /reservas/disponibilidad
```yaml
description: Verificar disponibilidad de un recurso
parameters:
  - name: recurso_id
    in: query
    required: true
    schema:
      type: integer
  - name: fecha
    in: query
    required: true
    schema:
      type: string
      format: date
responses:
  200:
    content:
      application/json:
        example:
          success: true
          data:
            recurso_id: 1
            fecha: "2026-01-22"
            horarios_ocupados:
              - hora_inicio: "09:00"
                hora_fin: "10:30"
                estado: "EN_USO"
              - hora_inicio: "14:00"
                hora_fin: "15:30"
                estado: "CONFIRMADA"
            horarios_disponibles:
              - hora_inicio: "08:00"
                hora_fin: "09:00"
              - hora_inicio: "10:30"
                hora_fin: "14:00"
```

### POST /reservas
```yaml
description: Crear nueva reserva
requestBody:
  content:
    application/json:
      schema:
        type: object
        required: [recurso_id, fecha, hora_inicio]
        properties:
          cliente_id:
            type: integer
          nombre_temporal:
            type: string
          telefono_contacto:
            type: string
          recurso_id:
            type: integer
          fecha:
            type: string
            format: date
          hora_inicio:
            type: string
            format: time
          duracion_minutos:
            type: integer
            default: 90
          adelanto:
            type: number
          adelanto_metodo:
            type: string
            enum: [EFECTIVO, YAPE]
          origen:
            type: string
            enum: [PRESENCIAL, TELEFONO, WHATSAPP, WEB]
          notas:
            type: string
responses:
  201:
    description: Reserva creada
```

### PATCH /reservas/{id}/confirmar
```yaml
description: Confirmar reserva pendiente
```

### PATCH /reservas/{id}/cancelar
```yaml
description: Cancelar reserva
```

### POST /reservas/{id}/vincular
```yaml
description: Vincular reserva con ingreso existente
requestBody:
  content:
    application/json:
      schema:
        type: object
        required: [ingreso_id]
        properties:
          ingreso_id:
            type: integer
```

## 6.6 Endpoints de Caja

### GET /caja/sesion-actual
```yaml
description: Obtener sesión de caja actual del usuario
responses:
  200:
    content:
      application/json:
        example:
          success: true
          data:
            sesion:
              id: 1
              usuario_id: 1
              monto_inicial: 200.00
              total_ingresos_efectivo: 523.50
              total_ingresos_yape: 324.00
              total_egresos: 85.00
              fecha_apertura: "2026-01-22T08:00:00Z"
              estado: "ABIERTA"
            movimientos:
              - id: 1
                tipo: "INGRESO"
                concepto: "Cierre cuenta - Juan Pérez"
                monto: 45.00
                metodo_pago: "EFECTIVO"
                created_at: "2026-01-22T10:23:00Z"
```

### POST /caja/abrir
```yaml
description: Abrir sesión de caja
requestBody:
  content:
    application/json:
      schema:
        type: object
        required: [monto_inicial]
        properties:
          monto_inicial:
            type: number
            minimum: 0
responses:
  201:
    description: Caja abierta
```

### POST /caja/cerrar
```yaml
description: Cerrar sesión de caja
requestBody:
  content:
    application/json:
      schema:
        type: object
        required: [monto_final]
        properties:
          monto_final:
            type: number
          notas:
            type: string
responses:
  200:
    content:
      application/json:
        example:
          success: true
          data:
            sesion:
              id: 1
              monto_inicial: 200.00
              monto_final: 640.00
              diferencia: 1.50
              total_ingresos_efectivo: 523.50
              total_egresos: 85.00
              estado: "CERRADA"
```

### POST /caja/egresos
```yaml
description: Registrar egreso de caja
requestBody:
  content:
    application/json:
      schema:
        type: object
        required: [concepto, monto, categoria]
        properties:
          concepto:
            type: string
          monto:
            type: number
            minimum: 0.01
          categoria:
            type: string
            enum: [COMPRAS, TRANSPORTE, SERVICIOS, MANTENIMIENTO, OTROS]
          notas:
            type: string
responses:
  201:
    description: Egreso registrado
```

## 6.7 Endpoints de Reportes

### GET /reportes/ventas
```yaml
description: Reporte de ventas
parameters:
  - name: fecha_inicio
    in: query
    required: true
    schema:
      type: string
      format: date
  - name: fecha_fin
    in: query
    required: true
    schema:
      type: string
      format: date
  - name: agrupar_por
    in: query
    schema:
      type: string
      enum: [dia, semana, mes]
      default: dia
responses:
  200:
    content:
      application/json:
        example:
          success: true
          data:
            totales:
              ingresos: 12450.00
              efectivo: 8230.00
              yape: 4220.00
              ticket_promedio: 52.30
              total_clientes: 238
            por_periodo:
              - fecha: "2026-01-20"
                total: 1234.00
                cantidad: 24
              - fecha: "2026-01-21"
                total: 1567.00
                cantidad: 30
```

### GET /reportes/productos
```yaml
description: Reporte de productos más vendidos
```

### GET /reportes/ocupacion
```yaml
description: Reporte de ocupación de servicios
```

### GET /reportes/caja
```yaml
description: Reporte de movimientos de caja
```
# 7. MÓDULOS DEL SISTEMA

## 7.1 Módulo de Autenticación

### Descripción
Sistema de autenticación basado en JWT con soporte para múltiples roles por usuario.

### Funcionalidades

| Función | Descripción | Endpoint |
|---------|-------------|----------|
| Login | Autenticación con username/password | POST /auth/login |
| Selección de Rol | Elegir rol cuando hay múltiples | POST /auth/select-role |
| Refresh Token | Renovar token de acceso | POST /auth/refresh |
| Logout | Cerrar sesión | POST /auth/logout |

### Configuración JWT

```php
return [
    'secret' => env('JWT_SECRET'),
    'algorithm' => 'HS256',
    'access_token_ttl' => 900,      // 15 minutos
    'refresh_token_ttl' => 604800,  // 7 días
];
```

## 7.2 Módulo de Ingresos

### Estados del Ingreso

```
ACTIVO → PENDIENTE_PAGO → CERRADO
                              ↓
                           ANULADO (solo admin)
```

### Reglas de Negocio

| Regla | Validación | Acción |
|-------|------------|--------|
| Cliente único | No puede tener otra cuenta activa | Bloquear creación |
| Mínimo 1 persona | total_personas > 0 | Error 422 |
| Alquileres pendientes | estado_alquiler = 'EN_USO' | Bloquear cierre |
| Llaves faltantes | entregadas > devueltas | Agregar penalidad |
| Pago mixto | efectivo + yape = total | Error si no cuadra |

## 7.3 Módulo de Reservas

### Estados de Reserva

```
PENDIENTE → CONFIRMADA → EN_USO → COMPLETADA
    ↓           ↓
CANCELADA    NO_SHOW
```

## 7.4 Módulo de Timer (Servicios con Tiempo)

### Descripción
Control de tiempo para servicios como Sauna y Jacuzzi con alertas visuales y sonoras.

### Arquitectura del Timer

```
┌─────────────────────────────────────────────────────────────────┐
│                      SERVIDOR (PHP)                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────┐    ┌─────────────────┐                     │
│  │ servicios_activos│    │ Cron Job        │                     │
│  │ (tabla BD)      │◄───│ cada 1 minuto   │                     │
│  └────────┬────────┘    └─────────────────┘                     │
│           │                                                     │
│           │ Actualiza estados:                                  │
│           │ - EN_CURSO → POR_VENCER (cuando quedan 10 min)     │
│           │ - POR_VENCER → VENCIDO (cuando tiempo = 0)         │
│           │                                                     │
└───────────┼─────────────────────────────────────────────────────┘
            │
            │ API: GET /servicios/activos
            │ (polling cada 30 segundos)
            │
┌───────────┼─────────────────────────────────────────────────────┐
│           ▼                      CLIENTE (React)                │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────┐    ┌─────────────────┐                     │
│  │ useTimer Hook   │    │ Timer Component │                     │
│  │                 │───▶│                 │                     │
│  │ - Countdown     │    │ - Color por     │                     │
│  │ - Estado        │    │   estado        │                     │
│  │ - Alertas       │    │ - Animaciones   │                     │
│  └─────────────────┘    │ - Sonido        │                     │
│                         └─────────────────┘                     │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Estados del Timer

| Estado | Condición | Color | Acción |
|--------|-----------|-------|--------|
| EN_CURSO | tiempo > 10 min | 🟢 Verde | Normal |
| POR_VENCER | 5 < tiempo ≤ 10 min | 🟡 Amarillo | Alerta visual |
| POR_VENCER | tiempo ≤ 5 min | 🟠 Naranja | Alerta visual + sonora |
| VENCIDO | tiempo ≤ 0 | 🔴 Rojo | Parpadeo + sonido continuo |

### Hook useTimer

```typescript
// src/hooks/useTimer.ts
interface UseTimerProps {
  endTime: Date;
  onAlert?: (minutesLeft: number) => void;
  onExpire?: () => void;
  alertMinutes?: number[];
}

export function useTimer({ endTime, onAlert, onExpire, alertMinutes = [10, 5, 1] }: UseTimerProps) {
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [isExpired, setIsExpired] = useState(false);
  const alertedRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    const calculateSeconds = () => {
      const now = new Date();
      const diff = Math.floor((endTime.getTime() - now.getTime()) / 1000);
      return Math.max(0, diff);
    };

    setSecondsLeft(calculateSeconds());

    const interval = setInterval(() => {
      const seconds = calculateSeconds();
      setSecondsLeft(seconds);

      const minutes = Math.ceil(seconds / 60);
      
      // Verificar alertas
      alertMinutes.forEach(alertMin => {
        if (minutes <= alertMin && !alertedRef.current.has(alertMin)) {
          alertedRef.current.add(alertMin);
          onAlert?.(minutes);
        }
      });

      // Verificar expiración
      if (seconds <= 0 && !isExpired) {
        setIsExpired(true);
        onExpire?.();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [endTime]);

  const formattedTime = useMemo(() => {
    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, [secondsLeft]);

  const minutes = Math.ceil(secondsLeft / 60);

  return {
    secondsLeft,
    minutes,
    formattedTime,
    isExpired,
    status: isExpired ? 'expired' : minutes <= 5 ? 'danger' : minutes <= 10 ? 'warning' : 'safe'
  };
}
```

### Extensión de Tiempo

```typescript
// Extender servicio
const extenderServicio = async (consumoId: number, minutosExtra: number) => {
  const response = await api.post(`/servicios/${consumoId}/extender`, {
    minutos: minutosExtra
  });
  
  // Actualiza hora_fin_estimada en BD
  // Recalcula precio adicional
  // Agrega al total del ingreso
  
  return response.data;
};
```

## 7.5 Módulo de Caja

### Descripción
Control de caja por turno con apertura, cierre, registro de egresos y cuadre.

### Flujo de Caja

```
┌─────────────────┐
│  INICIO TURNO   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  ABRIR CAJA     │ → Ingresar monto inicial
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  OPERACIONES    │ → Cierres de cuenta (automático)
│                 │ → Adelantos de reserva (automático)
│                 │ → Egresos (manual)
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  CERRAR CAJA    │ → Contar dinero físico
│                 │ → Comparar con esperado
│                 │ → Registrar diferencia
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   FIN TURNO     │
└─────────────────┘
```

### Cálculo de Cuadre

```typescript
interface CuadreCaja {
  monto_inicial: number;
  total_ingresos_efectivo: number;
  total_egresos: number;
  esperado_en_caja: number;  // inicial + ingresos_efectivo - egresos
  monto_contado: number;     // lo que el usuario reporta
  diferencia: number;        // contado - esperado
}

const calcularCuadre = (sesion: SesionCaja, montoContado: number): CuadreCaja => {
  const esperado = sesion.monto_inicial + 
                   sesion.total_ingresos_efectivo - 
                   sesion.total_egresos;
  
  return {
    monto_inicial: sesion.monto_inicial,
    total_ingresos_efectivo: sesion.total_ingresos_efectivo,
    total_egresos: sesion.total_egresos,
    esperado_en_caja: esperado,
    monto_contado: montoContado,
    diferencia: montoContado - esperado
  };
};
```

## 7.6 Módulo de Reportes

### Reportes Disponibles

| Reporte | Descripción | Filtros | Exportar |
|---------|-------------|---------|----------|
| Ventas General | Total por período | Fecha, método pago | PDF, Excel |
| Ventas por Trabajador | Cuentas cerradas por usuario | Fecha, usuario | PDF, Excel |
| Productos Vendidos | Top productos, stock | Fecha, categoría | PDF, Excel |
| Ocupación Servicios | % uso de saunas/jacuzzi | Fecha, recurso | PDF, Excel |
| Reservas | Tasa cumplimiento, no-shows | Fecha, estado | PDF, Excel |
| Caja | Movimientos por sesión | Fecha, usuario | PDF, Excel |
| Clientes | Top clientes, frecuencia | Fecha | PDF, Excel |
| Pérdidas | Items perdidos, montos | Fecha | PDF, Excel |
| Stock | Inventario actual, alertas | Categoría | PDF, Excel |
| Auditoría | Cambios en el sistema | Fecha, tabla, usuario | PDF |

### Ejemplo: Reporte de Ventas

```typescript
interface ReporteVentas {
  periodo: {
    inicio: string;
    fin: string;
  };
  totales: {
    ingresos: number;
    efectivo: number;
    yape: number;
    cuentas_cerradas: number;
    ticket_promedio: number;
    clientes_unicos: number;
  };
  por_dia: Array<{
    fecha: string;
    total: number;
    cantidad: number;
    efectivo: number;
    yape: number;
  }>;
  por_categoria: Array<{
    categoria: string;
    total: number;
    porcentaje: number;
  }>;
  comparativa: {
    periodo_anterior: number;
    variacion_porcentaje: number;
  };
}
```

---

# 8. UI/UX DESIGN SYSTEM

## 8.1 Paleta de Colores

### Colores Primarios (Tropical)

```css
:root {
  /* Verde Esmeralda - Principal */
  --primary-50: #f0fdf4;
  --primary-100: #dcfce7;
  --primary-200: #bbf7d0;
  --primary-300: #86efac;
  --primary-400: #4ade80;
  --primary-500: #22c55e;
  --primary-600: #16a34a;
  --primary-700: #15803d;
  --primary-800: #166534;
  --primary-900: #14532d;

  /* Neutrales Cálidos */
  --neutral-50: #fafaf9;
  --neutral-100: #f5f5f4;
  --neutral-200: #e7e5e4;
  --neutral-300: #d6d3d1;
  --neutral-400: #a8a29e;
  --neutral-500: #78716c;
  --neutral-600: #57534e;
  --neutral-700: #44403c;
  --neutral-800: #292524;
  --neutral-900: #1c1917;

  /* Estados Semánticos */
  --success: #10b981;
  --warning: #f59e0b;
  --error: #ef4444;
  --info: #0ea5e9;
}
```

## 8.2 Tipografía

```css
/* Display - Títulos */
--font-display: 'Plus Jakarta Sans', sans-serif;

/* Body - Texto general */
--font-body: 'Inter', sans-serif;

/* Mono - Precios, códigos, timers */
--font-mono: 'JetBrains Mono', monospace;

/* Escala */
--text-xs: 0.75rem;    /* 12px */
--text-sm: 0.875rem;   /* 14px */
--text-base: 1rem;     /* 16px */
--text-lg: 1.125rem;   /* 18px */
--text-xl: 1.25rem;    /* 20px */
--text-2xl: 1.5rem;    /* 24px */
--text-3xl: 1.875rem;  /* 30px */
--text-4xl: 2.25rem;   /* 36px */
```

## 8.3 Espaciado

```css
/* Sistema de 8px */
--space-1: 0.25rem;   /* 4px */
--space-2: 0.5rem;    /* 8px */
--space-3: 0.75rem;   /* 12px */
--space-4: 1rem;      /* 16px */
--space-5: 1.25rem;   /* 20px */
--space-6: 1.5rem;    /* 24px */
--space-8: 2rem;      /* 32px */
--space-10: 2.5rem;   /* 40px */
--space-12: 3rem;     /* 48px */
```

## 8.4 Componentes Base

### Button

```tsx
// Variantes
<Button variant="primary">Confirmar</Button>
<Button variant="secondary">Cancelar</Button>
<Button variant="danger">Eliminar</Button>
<Button variant="ghost">Ver más</Button>

// Tamaños
<Button size="sm">Pequeño</Button>
<Button size="md">Mediano</Button>
<Button size="lg">Grande</Button>

// Con icono
<Button icon={<PlusIcon />}>Nuevo Ingreso</Button>
```

### Card

```tsx
<Card>
  <CardHeader>
    <CardTitle>Cuentas Activas</CardTitle>
    <Badge>3</Badge>
  </CardHeader>
  <CardContent>
    {/* contenido */}
  </CardContent>
  <CardFooter>
    <Button>Ver todas</Button>
  </CardFooter>
</Card>
```

### Timer

```tsx
<Timer
  endTime={new Date('2026-01-22T11:30:00')}
  serviceName="Sauna Familiar"
  clientName="María García"
  onExpire={() => playAlert()}
  onExtend={(mins) => extenderServicio(mins)}
/>
```

## 8.5 Breakpoints Responsivos

```css
/* Mobile First */
--breakpoint-sm: 640px;   /* Móviles grandes */
--breakpoint-md: 768px;   /* Tablets */
--breakpoint-lg: 1024px;  /* Laptops */
--breakpoint-xl: 1280px;  /* Desktop */
--breakpoint-2xl: 1536px; /* Desktop grande */
```

## 8.6 Animaciones

```css
/* Transiciones base */
.transition-base {
  transition: all 200ms cubic-bezier(0.4, 0, 0.2, 1);
}

/* Entrada de página */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

/* Modal */
@keyframes slideUp {
  from { opacity: 0; transform: translateY(20px) scale(0.95); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

/* Timer vencido */
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}
```

---

# 9. PLAN DE MIGRACIÓN

## 9.1 Cronograma Detallado

### Fase 1: Preparación (Semana 1-2)

| Tarea | Duración | Entregable |
|-------|----------|------------|
| Configurar repositorio Git | 1 día | Repo con branches |
| Inicializar proyecto React + Vite + TS | 1 día | Proyecto base |
| Configurar TailwindCSS + Design System | 2 días | Tokens CSS |
| Crear base de datos nueva | 1 día | Schema SQL |
| Configurar API base PHP | 2 días | Endpoints auth |
| Configurar CORS y JWT | 1 día | Auth funcionando |
| Migrar datos existentes | 2 días | BD poblada |

### Fase 2: Autenticación y Layout (Semana 3)

| Tarea | Duración | Entregable |
|-------|----------|------------|
| Página de Login | 2 días | Login funcional |
| Selección de Rol | 1 día | Multi-rol |
| Layout principal (Header, Sidebar) | 2 días | Shell de la app |
| Protección de rutas | 1 día | Guards |
| Persistencia de sesión | 1 día | Remember me |

### Fase 3: Clientes (Semana 4)

| Tarea | Duración | Entregable |
|-------|----------|------------|
| API Clientes (CRUD) | 2 días | Endpoints |
| Búsqueda DNI (local + Factiliza) | 1 día | Integración API |
| Componente ClienteForm | 1 día | Formulario |
| Componente BuscarCliente | 1 día | Búsqueda rápida |

### Fase 4: Ingresos - Core (Semana 5-6)

| Tarea | Duración | Entregable |
|-------|----------|------------|
| API Ingresos | 3 días | Todos los endpoints |
| Dashboard con cuentas activas | 2 días | Vista principal |
| Wizard Nuevo Ingreso (3 pasos) | 3 días | Registro completo |
| Detalle de Cuenta | 2 días | Vista detalle |
| Gestión de Consumos | 2 días | Agregar/quitar |
| Gestión de Alquileres | 1 día | Devolver/pérdida |
| Gestión de Personas | 1 día | Agregar/modificar |

### Fase 5: Cierre de Cuenta (Semana 7)

| Tarea | Duración | Entregable |
|-------|----------|------------|
| Modal de Cierre | 2 días | UI completa |
| Validaciones de cierre | 1 día | Reglas de negocio |
| Pagos mixtos | 1 día | Efectivo + Yape |
| Generación de boleta | 1 día | PDF/Impresión |

### Fase 6: Productos (Semana 7-8)

| Tarea | Duración | Entregable |
|-------|----------|------------|
| API Productos | 1 día | CRUD |
| Lista de Productos | 1 día | Vista |
| Control de Stock | 1 día | Alertas |
| Categorías | 1 día | Gestión |

### Fase 7: Reservas (Semana 8-9)

| Tarea | Duración | Entregable |
|-------|----------|------------|
| API Reservas | 2 días | Todos los endpoints |
| Lista de Reservas del día | 1 día | Vista simple |
| Calendario visual | 3 días | Vista calendario |
| Nueva Reserva | 2 días | Formulario |
| Verificación disponibilidad | 1 día | Lógica |
| Vinculación con Ingreso | 1 día | Flujo completo |

### Fase 8: Timer de Servicios (Semana 10)

| Tarea | Duración | Entregable |
|-------|----------|------------|
| Tabla servicios_activos | 1 día | BD |
| API Timer | 1 día | Endpoints |
| Componente Timer | 2 días | UI con countdown |
| Alertas visuales y sonoras | 1 día | Notificaciones |
| Extensiones de tiempo | 1 día | Funcionalidad |
| Cron job servidor | 1 día | Actualización estados |

### Fase 9: Caja (Semana 11)

| Tarea | Duración | Entregable |
|-------|----------|------------|
| API Caja | 2 días | Endpoints |
| Apertura de Caja | 1 día | Modal |
| Panel de Caja | 2 días | Vista principal |
| Registro de Egresos | 1 día | Modal |
| Cierre con Cuadre | 1 día | Verificación |

### Fase 10: Pérdidas (Semana 11)

| Tarea | Duración | Entregable |
|-------|----------|------------|
| API Pérdidas | 1 día | Endpoints |
| Solicitud de pérdida | 1 día | Modal empleado |
| Panel Admin pérdidas | 1 día | Aprobación |

### Fase 11: Reportes (Semana 12)

| Tarea | Duración | Entregable |
|-------|----------|------------|
| API Reportes | 2 días | Consultas SQL |
| Reporte Ventas | 1 día | Con gráficos |
| Reporte Productos | 1 día | Con gráficos |
| Reporte Caja | 1 día | Historial |
| Exportar PDF/Excel | 1 día | Descargas |

### Fase 12: Configuración (Semana 13)

| Tarea | Duración | Entregable |
|-------|----------|------------|
| CRUD Usuarios | 1 día | Admin |
| CRUD Roles | 1 día | Permisos |
| Configuración Sistema | 1 día | Tarifas, etc. |
| Vista Auditoría | 1 día | Historial cambios |

### Fase 13: Pulido (Semana 14)

| Tarea | Duración | Entregable |
|-------|----------|------------|
| Responsivo móvil/tablet | 2 días | PWA ready |
| Testing E2E | 2 días | Pruebas |
| Optimización performance | 1 día | Lazy loading, caché |
| Documentación usuario | 1 día | Manual |
| Deploy producción | 1 día | Sistema en vivo |

## 9.2 Migración de Datos

### Script de Migración

```sql
-- 1. Migrar clientes
INSERT INTO clientes_new (dni, nombre_completo, telefono, ...)
SELECT dni, nombre, telefono, ...
FROM clientes_old;

-- 2. Migrar productos
INSERT INTO productos_new (codigo, nombre, precio_venta, stock_actual, ...)
SELECT codigo, nombre, precio, stock, ...
FROM productos_old;

-- 3. Migrar historial (opcional)
INSERT INTO ingresos_new (...)
SELECT ...
FROM ingresos_old
WHERE fecha_ingreso >= '2025-01-01'; -- Solo último año
```

### Validación Post-Migración

```sql
-- Verificar integridad
SELECT 'clientes' as tabla, 
       (SELECT COUNT(*) FROM clientes_old) as origen,
       (SELECT COUNT(*) FROM clientes_new) as destino,
       (SELECT COUNT(*) FROM clientes_old) - (SELECT COUNT(*) FROM clientes_new) as diferencia;
```

---

# 10. PLAN DE PRUEBAS

## 10.1 Pruebas Unitarias

### Frontend (Jest + React Testing Library)

```typescript
// __tests__/useTimer.test.ts
describe('useTimer', () => {
  it('debe calcular tiempo restante correctamente', () => {
    const endTime = new Date(Date.now() + 60000); // 1 minuto
    const { result } = renderHook(() => useTimer({ endTime }));
    
    expect(result.current.minutes).toBe(1);
    expect(result.current.isExpired).toBe(false);
  });

  it('debe marcar como vencido cuando tiempo = 0', async () => {
    const endTime = new Date(Date.now() - 1000); // Ya pasó
    const { result } = renderHook(() => useTimer({ endTime }));
    
    expect(result.current.isExpired).toBe(true);
  });
});
```

### Backend (PHPUnit)

```php
// tests/IngresoServiceTest.php
class IngresoServiceTest extends TestCase
{
    public function testCalcularTotalAcceso()
    {
        $service = new IngresoService();
        
        $total = $service->calcularTotalAcceso([
            'cantidad_adultos' => 2,
            'cantidad_ninos' => 1,
        ]);
        
        $this->assertEquals(26.00, $total); // 2*10 + 1*6
    }

    public function testNoPuedeCerrarConAlquileresPendientes()
    {
        $this->expectException(BusinessRuleException::class);
        
        $ingreso = Ingreso::factory()->create();
        Consumo::factory()->create([
            'ingreso_id' => $ingreso->id,
            'tipo' => 'ALQUILER',
            'estado_alquiler' => 'EN_USO'
        ]);
        
        $service = new IngresoService();
        $service->cerrar($ingreso->id, ['llaves_devueltas' => 2]);
    }
}
```

## 10.2 Pruebas de Integración

### Flujo de Ingreso Completo

```typescript
describe('Flujo de Ingreso', () => {
  it('debe completar ciclo completo: registro → consumos → cierre', async () => {
    // 1. Registrar ingreso
    const ingreso = await api.post('/ingresos', {
      cantidad_adultos: 2,
      llaves_entregadas: 2
    });
    expect(ingreso.data.estado).toBe('ACTIVO');

    // 2. Agregar consumo
    await api.post(`/ingresos/${ingreso.data.id}/consumos`, {
      producto_id: 1,
      cantidad: 2
    });

    // 3. Cerrar cuenta
    const cierre = await api.post(`/ingresos/${ingreso.data.id}/cerrar`, {
      llaves_devueltas: 2,
      metodo_pago: 'EFECTIVO'
    });
    
    expect(cierre.data.ingreso.estado).toBe('CERRADO');
    expect(cierre.data.boleta).toBeDefined();
  });
});
```

## 10.3 Pruebas E2E (Cypress)

```javascript
// cypress/e2e/nuevo-ingreso.cy.js
describe('Nuevo Ingreso', () => {
  beforeEach(() => {
    cy.login('recepcionista', 'password123');
  });

  it('debe registrar un nuevo ingreso con cliente existente', () => {
    cy.visit('/ingresos/nuevo');
    
    // Paso 1: Buscar cliente
    cy.get('[data-testid="dni-input"]').type('12345678');
    cy.get('[data-testid="buscar-btn"]').click();
    cy.contains('Juan Pérez').should('be.visible');
    cy.get('[data-testid="siguiente-btn"]').click();
    
    // Paso 2: Personas
    cy.get('[data-testid="adultos-incrementar"]').click().click();
    cy.get('[data-testid="ninos-incrementar"]').click();
    cy.get('[data-testid="siguiente-btn"]').click();
    
    // Paso 3: Confirmar
    cy.contains('Total: S/ 26.00').should('be.visible');
    cy.get('[data-testid="confirmar-btn"]').click();
    
    // Verificar éxito
    cy.contains('¡Ingreso Registrado!').should('be.visible');
  });
});
```

## 10.4 Matriz de Pruebas

| Módulo | Unitarias | Integración | E2E | Cobertura Meta |
|--------|-----------|-------------|-----|----------------|
| Auth | ✅ | ✅ | ✅ | 90% |
| Ingresos | ✅ | ✅ | ✅ | 85% |
| Consumos | ✅ | ✅ | ✅ | 85% |
| Reservas | ✅ | ✅ | ✅ | 80% |
| Timer | ✅ | ✅ | ✅ | 80% |
| Caja | ✅ | ✅ | ✅ | 85% |
| Reportes | ✅ | ✅ | ⚪ | 70% |

---

# 11. PLAN DE ROLLBACK

## 11.1 Estrategia de Rollback

### Escenario 1: Fallo en Deploy

```bash
# Si el deploy falla, revertir al último commit estable
git revert HEAD
git push origin main

# Restaurar base de datos desde backup
mysql -u root -p sauna_tropical < backup_pre_deploy.sql
```

### Escenario 2: Bug Crítico en Producción

```bash
# 1. Cambiar a modo mantenimiento
php artisan down --message="Mantenimiento en progreso"

# 2. Revertir código
git checkout v1.0.0-stable
git push origin main --force

# 3. Si hay cambios de BD, restaurar
mysql -u root -p < backup_YYYYMMDD_HHMMSS.sql

# 4. Quitar modo mantenimiento
php artisan up
```

### Escenario 3: Coexistencia Temporal

```
Semana 1-2: Sistema nuevo en paralelo (solo para pruebas)
Semana 3: Migración gradual (50% tráfico)
Semana 4: 100% tráfico al nuevo sistema
Semana 5-6: Sistema viejo disponible como backup
Semana 7+: Desactivar sistema viejo
```

## 11.2 Backups Automáticos

```bash
# Cron job diario a las 3 AM
0 3 * * * /usr/local/bin/backup_db.sh

# backup_db.sh
#!/bin/bash
FECHA=$(date +%Y%m%d_%H%M%S)
mysqldump -u root -p$DB_PASS sauna_tropical > /backups/db_$FECHA.sql
gzip /backups/db_$FECHA.sql

# Mantener solo últimos 30 días
find /backups -name "*.sql.gz" -mtime +30 -delete
```

---

# 12. SEGURIDAD

## 12.1 Mejoras Implementadas

| Vulnerabilidad Anterior | Solución Implementada |
|------------------------|----------------------|
| Totales desde cliente | Recalcular siempre en servidor |
| Sin CSRF | Tokens CSRF en formularios |
| SQL Injection potencial | PDO con prepared statements |
| Sin rate limiting | Rate limit: 100 req/min |
| Passwords en texto plano | bcrypt con cost 12 |
| Sin auditoría | Tabla auditoria con triggers |

## 12.2 Headers de Seguridad

```php
// Middleware de seguridad
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('X-XSS-Protection: 1; mode=block');
header('Strict-Transport-Security: max-age=31536000; includeSubDomains');
header('Content-Security-Policy: default-src \'self\'');
```

## 12.3 Validación de Entrada

```php
// Ejemplo: Validar datos de ingreso
$validator = new IngresoValidator();
$validator->validate([
    'cantidad_adultos' => ['required', 'integer', 'min:0', 'max:50'],
    'cantidad_ninos' => ['required', 'integer', 'min:0', 'max:50'],
    'llaves_entregadas' => ['required', 'integer', 'min:0', 'max:20'],
]);
```

---

# 13. MANTENIMIENTO Y SOPORTE

## 13.1 Monitoreo

| Métrica | Herramienta | Alerta |
|---------|-------------|--------|
| Uptime | UptimeRobot | < 99.5% |
| Response Time | New Relic | > 2s |
| Error Rate | Sentry | > 1% |
| DB Connections | MySQL Monitor | > 80% |
| Disk Space | Server Monitor | > 90% |

## 13.2 Logs

```
/var/log/sauna/
├── access.log      # Accesos HTTP
├── error.log       # Errores PHP
├── api.log         # Requests API
├── audit.log       # Acciones de usuario
└── cron.log        # Jobs programados
```

## 13.3 Soporte Post-Lanzamiento

| Período | Soporte Incluido |
|---------|------------------|
| Mes 1-3 | Corrección de bugs (urgentes 24h, normales 72h) |
| Mes 1-3 | Ajustes menores sin costo |
| Mes 4+ | Mantenimiento mensual (opcional) |
| Siempre | Documentación actualizada |

## 13.4 Capacitación

| Sesión | Duración | Audiencia |
|--------|----------|-----------|
| Uso general del sistema | 2 horas | Todos |
| Gestión de ingresos y cierre | 1 hora | Recepcionistas |
| Reportes y configuración | 1 hora | Administradores |
| Troubleshooting básico | 1 hora | Administradores |

---

# ANEXOS

## A. Glosario

| Término | Definición |
|---------|------------|
| Ingreso | Registro de entrada de cliente(s) al sauna |
| Cuenta | Sinónimo de ingreso activo |
| Consumo | Producto/servicio agregado a una cuenta |
| Alquiler | Producto prestado que debe devolverse |
| Reserva | Cita programada para un servicio |
| Sesión de Caja | Turno de trabajo con control de dinero |
| Cuadre | Verificación de dinero al cerrar caja |

## B. Contactos

| Rol | Nombre | Contacto |
|-----|--------|----------|
| Product Owner | [Cliente] | [email] |
| Tech Lead | [Desarrollador] | [email] |
| Soporte | [Equipo] | [email/teléfono] |

---

*Documento generado: Enero 2026*
*Versión: 2.0*
*Sistema de Gestión - Sauna Tropical*
