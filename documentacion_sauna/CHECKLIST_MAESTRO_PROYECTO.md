# ✅ CHECKLIST MAESTRO DEL PROYECTO
## Sistema de Gestión Sauna Tropical v2.0

---

# RESUMEN DE DOCUMENTOS

| # | Documento | Descripción | Estado |
|---|-----------|-------------|--------|
| 1 | DOCUMENTACION_TECNICA_COMPLETA | Especificaciones técnicas, BD, API | ✅ |
| 2 | PROPUESTA_UI_UX | Design system, wireframes | ✅ |
| 3 | GUIA_DESARROLLO_ORDEN_IMPLEMENTACION | Orden paso a paso | ✅ |
| 4 | CHECKLIST_MAESTRO | Este documento | ✅ |
| 5 | Prototipos JSX (5) | Dashboard, Ingreso, Reservas, Caja, Detalle | ✅ |

---

# CHECKLIST PRE-DESARROLLO

## Antes de Empezar

- [ ] Leer DOCUMENTACION_TECNICA_COMPLETA.md
- [ ] Revisar GUIA_DESARROLLO_ORDEN_IMPLEMENTACION.md
- [ ] Revisar PROPUESTA_UI_UX_SAUNA_TROPICAL.md
- [ ] Tener acceso al servidor de desarrollo
- [ ] Tener credenciales de base de datos
- [ ] Tener API key de Factiliza
- [ ] Instalar herramientas de desarrollo (VS Code, Node.js, PHP, MySQL)

---

# CHECKLIST POR FASE

## FASE 0: Preparación del Entorno
**Duración estimada: 3-4 días**

### Repositorio
- [ ] Crear repositorio Git
- [ ] Configurar .gitignore
- [ ] Crear branches (main, develop, feature/*)
- [ ] Primer commit

### Backend PHP
- [ ] Crear estructura de carpetas
- [ ] Inicializar Composer
- [ ] Instalar dependencias (JWT, dotenv)
- [ ] Crear .env con configuración
- [ ] Probar conexión a BD

### Frontend React
- [ ] Crear proyecto con Vite + TypeScript
- [ ] Instalar dependencias principales
- [ ] Configurar TailwindCSS
- [ ] Configurar ESLint y Prettier
- [ ] Probar que compila correctamente

### Base de Datos
- [ ] Crear base de datos
- [ ] Ejecutar script de tablas
- [ ] Insertar datos de prueba
- [ ] Verificar estructura

### Verificación Final Fase 0
- [ ] `npm run dev` funciona sin errores
- [ ] Backend responde en localhost:8000
- [ ] BD conecta correctamente
- [ ] Git funcionando

---

## FASE 1: Fundamentos
**Duración estimada: 4-5 días**

### Componentes UI
- [ ] Button.tsx
- [ ] Input.tsx
- [ ] Select.tsx
- [ ] Modal.tsx
- [ ] Card.tsx
- [ ] Badge.tsx
- [ ] Toast.tsx (react-hot-toast)
- [ ] Skeleton.tsx
- [ ] Spinner.tsx
- [ ] index.ts (exports)

### Configuración API
- [ ] axios.config.ts con interceptors
- [ ] Manejo de errores global
- [ ] Headers de autenticación

### React Query
- [ ] QueryClient configurado
- [ ] Provider en main.tsx
- [ ] Opciones por defecto

### Layout Principal
- [ ] Header.tsx
- [ ] Sidebar.tsx
- [ ] BottomNav.tsx (mobile)
- [ ] MainLayout.tsx
- [ ] AuthLayout.tsx

### Router
- [ ] Rutas públicas (login)
- [ ] Rutas protegidas
- [ ] ProtectedRoute component
- [ ] Lazy loading configurado

### Backend Base
- [ ] Entry point (index.php)
- [ ] Router básico
- [ ] CORS configurado
- [ ] Response helper class

### Verificación Final Fase 1
- [ ] Componentes UI renderizan correctamente
- [ ] Layout se ve bien en desktop y mobile
- [ ] Router navega correctamente
- [ ] API responde a requests

---

## FASE 2: Autenticación
**Duración estimada: 4-5 días**

### Backend
- [ ] AuthController.php
- [ ] AuthService.php
- [ ] JWT.php (generación/validación)
- [ ] AuthMiddleware.php
- [ ] Endpoint POST /auth/login
- [ ] Endpoint POST /auth/select-role
- [ ] Endpoint POST /auth/refresh
- [ ] Endpoint POST /auth/logout

### Frontend
- [ ] authStore.ts (Zustand)
- [ ] useAuth hook
- [ ] Login.tsx page
- [ ] SeleccionarRol.tsx page
- [ ] ProtectedRoute.tsx mejorado
- [ ] Persistencia de sesión

### Tests
- [ ] Login con credenciales válidas
- [ ] Login con credenciales inválidas
- [ ] Selección de rol
- [ ] Token expirado → redirect a login
- [ ] Refresh token funcionando

### Verificación Final Fase 2
- [ ] Flujo login completo funciona
- [ ] Múltiples roles funciona
- [ ] Sesión persiste al recargar
- [ ] Logout limpia sesión

---

## FASE 3: Módulo Clientes
**Duración estimada: 3-4 días**

### Backend
- [ ] ClienteController.php
- [ ] ClienteModel.php
- [ ] FactilizaService.php
- [ ] GET /clientes/buscar
- [ ] POST /clientes
- [ ] GET /clientes/{id}
- [ ] PUT /clientes/{id}

### Frontend
- [ ] clientes.api.ts
- [ ] useBuscarCliente hook
- [ ] useCrearCliente hook
- [ ] BuscarCliente.tsx component
- [ ] ClienteForm.tsx component
- [ ] ClienteCard.tsx component

### Tests
- [ ] Buscar por DNI existente (local)
- [ ] Buscar por DNI nuevo (Factiliza)
- [ ] Crear cliente nuevo
- [ ] Validación de campos

### Verificación Final Fase 3
- [ ] Búsqueda por DNI funciona
- [ ] Integración Factiliza funciona
- [ ] Crear cliente funciona
- [ ] Componente reutilizable

---

## FASE 4: Módulo Ingresos (Core)
**Duración estimada: 7-8 días**

### Backend
- [ ] IngresoController.php
- [ ] IngresoModel.php
- [ ] ConsumoModel.php
- [ ] GET /ingresos/activos
- [ ] POST /ingresos
- [ ] GET /ingresos/{id}
- [ ] PATCH /ingresos/{id}/personas
- [ ] POST /ingresos/{id}/consumos
- [ ] DELETE /ingresos/{id}/consumos/{id}
- [ ] PATCH /ingresos/{id}/consumos/{id}/devolver
- [ ] Validaciones de negocio

### Frontend
- [ ] ingresos.api.ts
- [ ] useIngresosActivos hook
- [ ] useIngresoDetalle hook
- [ ] useCrearIngreso mutation
- [ ] useAgregarConsumo mutation

### Páginas
- [ ] Dashboard.tsx con CuentasActivas widget
- [ ] IngresoNuevo.tsx (wizard 3 pasos)
  - [ ] Paso 1: Buscar cliente
  - [ ] Paso 2: Cantidad personas
  - [ ] Paso 3: Confirmar
- [ ] IngresoDetalle.tsx
  - [ ] Info cliente
  - [ ] Lista personas
  - [ ] Lista consumos
  - [ ] Resumen totales

### Funcionalidades
- [ ] Ver cuentas activas en dashboard
- [ ] Crear nuevo ingreso
- [ ] Ver detalle de cuenta
- [ ] Agregar consumo
- [ ] Eliminar consumo
- [ ] Modificar personas
- [ ] Devolver alquiler

### Verificación Final Fase 4
- [ ] Dashboard muestra cuentas activas
- [ ] Wizard de ingreso completo
- [ ] Detalle de cuenta funciona
- [ ] Consumos se agregan/eliminan
- [ ] Stock se actualiza

---

## FASE 5: Módulo Productos
**Duración estimada: 3-4 días**

### Backend
- [ ] ProductoController.php
- [ ] ProductoModel.php
- [ ] CategoriaModel.php
- [ ] CRUD endpoints

### Frontend
- [ ] productos.api.ts
- [ ] useProductos hook
- [ ] ProductosLista.tsx
- [ ] ProductoForm.tsx
- [ ] AlertaStock component

### Verificación Final Fase 5
- [ ] CRUD productos funciona
- [ ] Filtros por categoría
- [ ] Alertas stock bajo
- [ ] Búsqueda funciona

---

## FASE 6: Cierre de Cuenta
**Duración estimada: 4-5 días**

### Backend
- [ ] Endpoint POST /ingresos/{id}/cerrar
- [ ] BoletaModel.php
- [ ] Validación alquileres pendientes
- [ ] Validación llaves
- [ ] Cálculo penalidades
- [ ] Generación boleta
- [ ] Transacción completa

### Frontend
- [ ] ModalCerrarCuenta.tsx
  - [ ] Verificación llaves
  - [ ] Alquileres pendientes
  - [ ] Selección método pago
  - [ ] Pagos mixtos
  - [ ] Resumen
- [ ] useCerrarCuenta mutation
- [ ] Boleta preview
- [ ] Impresión 80mm

### Tests
- [ ] Cerrar con todo devuelto
- [ ] Cerrar con llaves faltantes (penalidad)
- [ ] Bloquear si hay alquileres EN_USO
- [ ] Pago efectivo
- [ ] Pago Yape
- [ ] Pago mixto

### Verificación Final Fase 6
- [ ] Modal de cierre completo
- [ ] Validaciones funcionan
- [ ] Pagos mixtos funcionan
- [ ] Boleta se genera
- [ ] Impresión funciona

---

## FASE 7: Módulo Caja
**Duración estimada: 4-5 días**

### Backend
- [ ] CajaController.php
- [ ] SesionCajaModel.php
- [ ] MovimientoCajaModel.php
- [ ] POST /caja/abrir
- [ ] GET /caja/sesion-actual
- [ ] POST /caja/egresos
- [ ] POST /caja/cerrar

### Frontend
- [ ] caja.api.ts
- [ ] useCaja hook
- [ ] cajaStore.ts
- [ ] CajaPanel.tsx
- [ ] ModalAbrirCaja.tsx
- [ ] ModalCerrarCaja.tsx
- [ ] ModalEgreso.tsx
- [ ] MovimientosList.tsx

### Verificación Final Fase 7
- [ ] Abrir caja funciona
- [ ] Movimientos se registran automáticamente
- [ ] Egresos manuales funcionan
- [ ] Cierre con cuadre funciona
- [ ] Historial de sesiones

---

## FASE 8: Módulo Reservas
**Duración estimada: 6-7 días**

### Backend
- [ ] ReservaController.php
- [ ] ReservaModel.php
- [ ] RecursoModel.php
- [ ] GET /reservas (filtros)
- [ ] GET /reservas/disponibilidad
- [ ] POST /reservas
- [ ] PATCH /reservas/{id}/confirmar
- [ ] PATCH /reservas/{id}/cancelar
- [ ] POST /reservas/{id}/vincular

### Frontend
- [ ] reservas.api.ts
- [ ] useReservas hook
- [ ] useDisponibilidad hook
- [ ] ReservasLista.tsx
- [ ] CalendarioReservas.tsx
- [ ] ModalNuevaReserva.tsx
- [ ] ReservaCard.tsx

### Verificación Final Fase 8
- [ ] Lista de reservas del día
- [ ] Calendario visual funciona
- [ ] Verificación disponibilidad
- [ ] Crear reserva funciona
- [ ] Vincular con ingreso funciona

---

## FASE 9: Timer de Servicios
**Duración estimada: 4-5 días**

### Backend
- [ ] Tabla servicios_activos
- [ ] ServicioActivoController.php
- [ ] Cron job actualización estados
- [ ] GET /servicios/activos
- [ ] POST /servicios/{id}/extender

### Frontend
- [ ] useTimer.ts hook
- [ ] ServicioTimer.tsx component
- [ ] Alertas visuales (colores)
- [ ] Alertas sonoras
- [ ] ModalExtender.tsx
- [ ] Widget en dashboard

### Verificación Final Fase 9
- [ ] Timer cuenta regresiva
- [ ] Colores cambian según estado
- [ ] Alerta a 10, 5, 0 minutos
- [ ] Sonido funciona
- [ ] Extensiones funcionan

---

## FASE 10: Pérdidas y Penalidades
**Duración estimada: 2-3 días**

### Backend
- [ ] SolicitudPerdidaModel.php
- [ ] Endpoints CRUD
- [ ] Flujo aprobación

### Frontend
- [ ] ModalSolicitarPerdida.tsx
- [ ] PanelPerdidas.tsx (admin)
- [ ] ModalAprobarPerdida.tsx

### Verificación Final Fase 10
- [ ] Solicitar pérdida funciona
- [ ] Admin ve solicitudes
- [ ] Aprobar con monto variable
- [ ] Se agrega a cuenta

---

## FASE 11: Reportes
**Duración estimada: 4-5 días**

### Backend
- [ ] ReporteController.php
- [ ] Consultas SQL optimizadas
- [ ] GET /reportes/ventas
- [ ] GET /reportes/productos
- [ ] GET /reportes/caja
- [ ] GET /reportes/ocupacion

### Frontend
- [ ] reportes.api.ts
- [ ] ReportesPanel.tsx
- [ ] Gráficos con Recharts
- [ ] Filtros por fecha
- [ ] Exportar PDF
- [ ] Exportar Excel

### Verificación Final Fase 11
- [ ] Reporte ventas con gráfico
- [ ] Reporte productos
- [ ] Reporte caja
- [ ] Exportar funciona

---

## FASE 12: Configuración y Admin
**Duración estimada: 3-4 días**

### Backend
- [ ] UsuarioController.php (CRUD)
- [ ] RolController.php
- [ ] ConfigController.php
- [ ] AuditoriaController.php

### Frontend
- [ ] UsuariosLista.tsx
- [ ] UsuarioForm.tsx
- [ ] RolesConfig.tsx
- [ ] TarifasConfig.tsx
- [ ] AuditoriaLista.tsx

### Verificación Final Fase 12
- [ ] CRUD usuarios
- [ ] Asignar roles
- [ ] Cambiar tarifas
- [ ] Ver auditoría

---

## FASE 13: Pulido y Deploy
**Duración estimada: 5-7 días**

### Responsivo
- [ ] Dashboard mobile
- [ ] Ingresos mobile
- [ ] Reservas mobile
- [ ] Caja mobile
- [ ] Bottom nav funciona

### Performance
- [ ] Lazy loading rutas
- [ ] Code splitting
- [ ] Optimizar imágenes
- [ ] Caché de queries

### Testing
- [ ] Tests E2E principales flujos
- [ ] Tests de regresión
- [ ] Tests en diferentes navegadores
- [ ] Tests en móvil real

### Documentación
- [ ] README actualizado
- [ ] Manual de usuario
- [ ] Videos tutoriales (opcional)

### Deploy
- [ ] Configurar servidor producción
- [ ] Configurar dominio/SSL
- [ ] Build de producción
- [ ] Migrar base de datos
- [ ] Deploy frontend
- [ ] Deploy backend
- [ ] Verificar todo funciona

### Post-Deploy
- [ ] Monitoreo configurado
- [ ] Backups automáticos
- [ ] Capacitación usuarios
- [ ] Soporte inicial

### Verificación Final Fase 13
- [ ] App funciona en producción
- [ ] Responsivo en todos los dispositivos
- [ ] Performance aceptable (<2s carga)
- [ ] Sin errores críticos
- [ ] Usuarios capacitados

---

# CHECKLIST DE ENTREGA FINAL

## Código
- [ ] Código limpio y comentado
- [ ] Sin console.logs en producción
- [ ] Sin credenciales hardcodeadas
- [ ] .env.example actualizado

## Documentación
- [ ] README con instrucciones de instalación
- [ ] Documentación de API actualizada
- [ ] Manual de usuario entregado

## Servidor
- [ ] SSL configurado (HTTPS)
- [ ] Backups automáticos funcionando
- [ ] Monitoreo activo
- [ ] Logs configurados

## Cliente
- [ ] Capacitación realizada
- [ ] Credenciales entregadas
- [ ] Canal de soporte definido
- [ ] Periodo de garantía acordado

---

# MÉTRICAS DE CALIDAD

## Performance
| Métrica | Objetivo | Actual |
|---------|----------|--------|
| Tiempo carga inicial | < 3s | |
| Tiempo búsqueda DNI | < 1s | |
| Tiempo crear ingreso | < 2s | |
| Tiempo cerrar cuenta | < 3s | |

## Usabilidad
| Métrica | Objetivo | Actual |
|---------|----------|--------|
| Clics para nuevo ingreso | ≤ 5 | |
| Clics para cerrar cuenta | ≤ 4 | |
| Errores por operación | < 5% | |

## Cobertura Tests
| Módulo | Objetivo | Actual |
|--------|----------|--------|
| Auth | 90% | |
| Ingresos | 85% | |
| Caja | 85% | |
| Reservas | 80% | |

---

*Última actualización: Enero 2026*
