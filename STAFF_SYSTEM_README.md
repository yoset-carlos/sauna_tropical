# Sistema de Gestión de Personal - Sauna Tropical v2

## 🎯 Características Implementadas

### 1. **Panel Visual de Estado de Turno (Real-Time)**
- ✅ Cards dinámicas con fotos de empleados
- ✅ Indicadores de estado tipo semáforo:
  - 🟢 **Verde (EN TURNO)**: Personal activo trabajando
  - 🟡 **Amarillo (EN DESCANSO)**: Personal en pausa/almuerzo
  - 🔴 **Gris (FUERA DE TURNO)**: Personal que aún no ha llegado
- ✅ Contador de tiempo real mostrando horas activas (ej: "04h 20m")
- ✅ Auto-actualización cada 10 segundos

### 2. **Marcado Sin Fricción**
- ✅ **Teclado Numérico Táctil**: Estilo cajero ATM para PIN de 4 dígitos
- ✅ **4 Tipos de Marcación**:
  - Marcar Entrada
  - Marcar Salida
  - Inicio Descanso
  - Fin Descanso
- ✅ **Animación de Éxito**: Checkmark verde con mensaje personalizado
  - "¡Hola Maria! Que tengas un excelente turno hoy 💪"
  - "¡Descansa bien! Nos vemos mañana 👋"
  - "¡Disfruta tu descanso! ☕"
  - "¡Bienvenido de vuelta! 🚀"

### 3. **Gestión de Disponibilidad**
- ✅ Campo `disponible` en base de datos
- ✅ Toggle automático al marcar entrada/salida/descanso
- ✅ Badge visual "Disponible" / "Ocupado" en cards
- ✅ Endpoint `/asistencia/toggledisponibilidad` para cambios manuales

### 4. **Panel de Administración de Personal**
- ✅ Crear/Editar usuarios con:
  - Código PIN de 4 dígitos (hasheado con `password_hash`)
  - URL de foto de perfil
  - Asignación de roles múltiples
  - Estado activo/inactivo
- ✅ Vista previa de foto al ingresar URL
- ✅ Búsqueda en tiempo real por nombre o username

### 5. **Base de Datos**
```sql
-- Tabla: usuarios (modificada)
ALTER TABLE usuarios ADD COLUMN pin_code VARCHAR(255) NULL;
ALTER TABLE usuarios ADD COLUMN foto_perfil VARCHAR(255) NULL;
ALTER TABLE usuarios ADD COLUMN disponible TINYINT(1) DEFAULT 1;

-- Tabla: asistencias (nueva)
CREATE TABLE asistencias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    fecha DATE NOT NULL,
    hora_entrada DATETIME NULL,
    hora_salida DATETIME NULL,
    inicio_descanso DATETIME NULL,
    fin_descanso DATETIME NULL,
    estado ENUM('ACTIVO', 'DESCANSO', 'FINALIZADO') DEFAULT 'ACTIVO',
    foto_entrada VARCHAR(255) NULL,
    minutos_tardanza INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);
```

## 📁 Archivos Creados

### Backend (PHP)
1. `/backend/migration_staff.php` - Script de migración de base de datos
2. `/backend/src/Controllers/AsistenciaController.php` - Controlador principal
3. `/backend/src/Controllers/UserController.php` - Actualizado con PIN y foto
4. `/backend/public/index.php` - Rutas agregadas:
   - `POST /asistencia/marcar`
   - `GET /asistencia/dashboard`
   - `POST /asistencia/toggledisponibilidad`

### Frontend (React + TypeScript)
1. `/frontend/src/pages/StaffDashboardPage.tsx` - Dashboard en tiempo real
2. `/frontend/src/components/staff/ClockInModal.tsx` - Modal de marcación
3. `/frontend/src/pages/admin/StaffManagementPage.tsx` - Panel admin
4. `/frontend/src/components/staff/StaffEditModal.tsx` - Editor de usuarios
5. `/frontend/src/Router.tsx` - Rutas agregadas:
   - `/staff` - Dashboard de asistencia
   - `/admin/staff` - Gestión de personal

## 🚀 Cómo Usar

### 1. Ejecutar Migración
```bash
cd c:/xampp/htdocs/sistema_s/backend
php migration_staff.php
```

### 2. Configurar PINs para Personal
1. Ir a `/admin/staff` en el navegador
2. Editar cada usuario
3. Asignar un PIN de 4 dígitos (ej: 1234)
4. (Opcional) Agregar URL de foto de perfil

### 3. Marcar Asistencia
1. Ir a `/staff`
2. Click en "Marcar Asistencia"
3. Seleccionar tipo (Entrada/Salida/Descanso)
4. Ingresar PIN de 4 dígitos
5. ¡Listo! Verás animación de confirmación

## 🎨 Características de Diseño

- **Gradientes modernos**: Emerald, Amber, Stone
- **Animaciones suaves**: fade-in, zoom-in, bounce
- **Responsive**: Grid adaptable (1-4 columnas según pantalla)
- **Estados visuales claros**: Colores diferenciados por estado
- **Feedback inmediato**: Toasts y animaciones de éxito

## 📊 Próximas Mejoras (Opcionales)

### Gamificación
- [ ] Insignias de desempeño ("Empleado del mes", "100% Puntualidad")
- [ ] Reporte mensual automático de horas trabajadas
- [ ] Cálculo de tardanzas y bonificaciones
- [ ] Dashboard de métricas individuales

### Funcionalidades Avanzadas
- [ ] Escaneo QR para marcación móvil
- [ ] Captura de foto con webcam al marcar
- [ ] Notificaciones push para recordatorios
- [ ] Integración con sistema de nómina
- [ ] Línea de tiempo de actividad diaria
- [ ] Exportación de reportes a Excel/PDF

## 🔐 Seguridad

- ✅ PINs hasheados con `password_hash()` (bcrypt)
- ✅ Validación de PIN en backend (no se envía hash al frontend)
- ✅ Verificación de sesión activa antes de marcar
- ✅ Prevención de marcaciones duplicadas
- ✅ Logs de todas las marcaciones con timestamp

## 📱 Acceso Rápido

- **Dashboard de Asistencia**: `http://localhost:5173/staff`
- **Gestión de Personal**: `http://localhost:5173/admin/staff`
- **API Endpoints**:
  - `POST /asistencia/marcar` - Marcar entrada/salida
  - `GET /asistencia/dashboard` - Estado actual del personal
  - `POST /asistencia/toggledisponibilidad` - Cambiar disponibilidad

---

**Sistema desarrollado por Antigravity AI para Sauna Tropical v2** 🌴
