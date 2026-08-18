# 🚀 Guía Rápida - Sistema de Asistencia con QR

## ✅ Instalación Completada

La base de datos ya fue migrada exitosamente. Ahora puedes probar el sistema.

## 📱 Cómo Usar el Sistema de QR

### 1. **Crear un Usuario de Prueba con PIN**

Ve a: `http://localhost:5173/admin/staff`

1. Click en "Nuevo Usuario"
2. Completa los datos:
   - Nombre Completo: `Maria Lopez`
   - Username: `maria`
   - Contraseña: `1234`
   - **PIN Code: `1234`** ⭐ (Importante para QR)
   - Foto (opcional): `https://i.pravatar.cc/150?img=1`
   - Selecciona un rol (ej: Recepcionista)
3. Click en "Crear Usuario"

### 2. **Generar Código QR Personal**

1. En la lista de usuarios, busca a "Maria Lopez"
2. Click en el botón **"QR"** (morado)
3. Ingresa el PIN cuando te lo pida: `1234`
4. Selecciona el tipo de marcación (ej: **Entrada**)
5. Click en **"Descargar Código QR"**
6. El QR se descargará como imagen PNG

### 3. **Probar el Escaneo QR**

#### Opción A: Desde tu móvil
1. Abre la imagen QR descargada en tu teléfono
2. Usa la cámara de otro teléfono para escanear el QR
3. Te llevará a: `http://localhost:5173/qr-clock?pin=1234&tipo=ENTRADA`
4. Click en "Confirmar Marcación"
5. ¡Verás la animación de éxito! ✅

#### Opción B: Simulación en PC
1. Copia la URL del QR (se muestra debajo del código)
2. Pégala en tu navegador
3. Click en "Confirmar Marcación"

### 4. **Ver el Dashboard en Tiempo Real**

Ve a: `http://localhost:5173/staff`

Verás:
- 🟢 **Card Verde** de Maria Lopez con estado "EN TURNO"
- ⏱️ Contador de tiempo activo
- ✅ Badge "Disponible"

### 5. **Marcar Salida/Descanso**

Puedes:
- **Desde el Dashboard**: Click en "Marcar Asistencia" → Ingresar PIN
- **Desde QR**: Generar nuevo QR con tipo "Salida" o "Descanso"

## 🎯 Flujo Completo de Prueba

```
1. Admin crea usuario con PIN
   ↓
2. Admin genera QR para el usuario
   ↓
3. Usuario descarga QR a su móvil
   ↓
4. Usuario escanea QR al llegar
   ↓
5. Sistema marca entrada automáticamente
   ↓
6. Dashboard muestra estado en tiempo real
```

## 📊 Tipos de QR Disponibles

Puedes generar 4 tipos de QR diferentes:

1. **📥 Entrada** - Para marcar llegada
2. **📤 Salida** - Para marcar salida
3. **☕ Descanso** - Para iniciar pausa/almuerzo
4. **✅ Retorno** - Para terminar descanso

## 🔧 Solución de Problemas

### "Código QR inválido"
- Verifica que el PIN sea correcto (4 dígitos)
- Asegúrate de que el usuario tenga PIN configurado

### "No se puede marcar entrada"
- Verifica que no haya una entrada ya marcada hoy
- Revisa el estado en el dashboard

### QR no funciona desde móvil
- Asegúrate de estar en la misma red local
- Usa la IP de tu PC en lugar de `localhost`
- Ejemplo: `http://192.168.1.100:5173/qr-clock?pin=1234&tipo=ENTRADA`

## 🌟 Características del Sistema

✅ PIN seguro (hasheado con bcrypt)
✅ QR descargable en PNG
✅ 4 tipos de marcación
✅ Dashboard en tiempo real
✅ Animaciones de éxito
✅ Mensajes personalizados
✅ Auto-actualización cada 10 segundos

## 📱 Para Producción

Cuando despliegues en producción:

1. Cambia `localhost` por tu dominio real
2. Usa HTTPS para seguridad
3. Considera generar tokens temporales en lugar de PINs en URLs
4. Implementa captura de foto con webcam
5. Agrega notificaciones push

---

**¡Listo para probar!** 🎉

Accede a: `http://localhost:5173/admin/staff`
