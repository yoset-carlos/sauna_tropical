# 🎯 GUÍA RÁPIDA - Sistema de Personal

## ✅ **URLs Actualizadas del Sistema**

### **Para Empleados:**
- **Login con PIN:** `http://localhost:5173/qr-login` 🔑
- **Dashboard Asistencia:** `http://localhost:5173/staff` 📊

### **Para Administradores:**
- **Login Tradicional:** `http://localhost:5173/login` 🔐
- **Gestión de Personal:** `http://localhost:5173/admin/personal` 👥
- **Dashboard Principal:** `http://localhost:5173/dashboard` 📈

---

## 🚀 **Cómo Crear un Empleado (PASO A PASO)**

### **1. Inicia Sesión como Admin**
```
URL: http://localhost:5173/login
Usuario: admin (o tu usuario admin)
Contraseña: tu contraseña
```

### **2. Ve a Gestión de Personal**
```
URL: http://localhost:5173/admin/personal
```

### **3. Click en "Nuevo Usuario"**

### **4. Completa el Formulario:**

```
┌─────────────────────────────────────────┐
│ Nombre Completo: Juan Perez             │
│ Username: juan                          │
│ Contraseña: 1234                        │
│ PIN: 1234  ⭐ (4 dígitos)               │
│ Foto: https://i.pravatar.cc/150?img=12 │
│ Roles: ☑ Recepcionista                 │
└─────────────────────────────────────────┘
```

### **5. Click en "Crear Usuario"**

---

## 📱 **Cómo el Empleado Ingresa al Sistema**

### **Opción 1: Desde PC/Tablet en Recepción**

1. Abre: `http://localhost:5173/qr-login`
2. Ingresa PIN: `1234`
3. ✅ Asistencia marcada automáticamente
4. ✅ Sesión iniciada
5. ✅ Acceso al sistema

### **Opción 2: Desde Móvil con QR**

1. En `/admin/personal`, click en botón **"QR"** del empleado
2. Ingresa el PIN cuando lo pida
3. Descarga el código QR
4. Empleado escanea QR desde su móvil
5. ✅ Asistencia marcada + Login automático

---

## 🎨 **Campos del Formulario de Empleados**

| Campo | Descripción | Requerido | Ejemplo |
|-------|-------------|-----------|---------|
| **Nombre Completo** | Nombre del empleado | ✅ Sí | Juan Perez |
| **Username** | Usuario para login tradicional | ✅ Sí | juan |
| **Contraseña** | Contraseña del sistema | ✅ Sí | 1234 |
| **PIN** | Código de 4 dígitos para login rápido | ⭐ Recomendado | 1234 |
| **Foto** | URL de imagen de perfil | ❌ No | https://... |
| **Roles** | Permisos del empleado | ✅ Sí | Recepcionista |

---

## 🔑 **Diferencias: PIN vs Contraseña**

### **PIN (4 dígitos):**
- ✅ Para login rápido en tablet/kiosko
- ✅ Marca asistencia automáticamente
- ✅ Acceso directo sin pasos extras
- ✅ Ideal para personal operativo

### **Contraseña (tradicional):**
- ✅ Para login desde cualquier dispositivo
- ✅ Más seguro para administradores
- ❌ NO marca asistencia
- ✅ Permite selección de roles

---

## 📊 **Flujo Completo de un Empleado**

```
1. Llega al trabajo
   ↓
2. Abre tablet en recepción
   ↓
3. Ingresa su PIN: 1234
   ↓
4. ✅ Sistema marca asistencia (ENTRADA)
   ↓
5. ✅ Login automático
   ↓
6. ✅ Acceso a su panel de trabajo
   ↓
7. Durante el día: puede marcar descansos
   ↓
8. Al salir: marca SALIDA con su PIN
```

---

## 🎯 **Tipos de Marcación Disponibles**

1. **📥 ENTRADA** - Al llegar al trabajo
2. **📤 SALIDA** - Al terminar el turno
3. **☕ INICIO DESCANSO** - Para almuerzo/pausa
4. **✅ FIN DESCANSO** - Al regresar de descanso

---

## 🔧 **Solución de Problemas**

### **"No veo el campo de PIN"**
- ✅ Asegúrate de estar en `/admin/personal` (NO en `/admin/usuarios`)

### **"El PIN no funciona"**
- Verifica que el usuario tenga PIN configurado
- El PIN debe ser exactamente 4 dígitos
- Prueba regenerar el PIN

### **"No aparece la pantalla de login"**
- Abre: `http://localhost:5173/qr-login` (con `/qr-login`)
- Limpia caché del navegador (Ctrl + Shift + R)

---

## 📱 **URLs Importantes (Resumen)**

```
Login Empleados:     /qr-login
Login Admin:         /login
Gestión Personal:    /admin/personal  ⭐
Dashboard Asistencia: /staff
Dashboard Principal: /dashboard
```

---

**¡Sistema listo para usar!** 🎉

**Próximo paso:** Crea tu primer empleado en `/admin/personal`
