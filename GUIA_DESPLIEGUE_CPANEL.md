# 🚀 Guía de Despliegue en cPanel - Sistema Sauna Tropical

Esta guía detalla los pasos necesarios para subir la actualización del sistema al hosting.

---

## 1. Preparación del Frontend (React + Vite)
El frontend debe compilarse para generar archivos estáticos optimizados.

1.  Abre una terminal en `sistema_s/frontend/`.
2.  Ejecuta el comando:
    ```bash
    npm run build
    ```
3.  Al finalizar, se habrá creado la carpeta `dist/`.
4.  Entra a `dist/`, selecciona todos los archivos y carpetas internos.
5.  Comprímelos en un archivo llamado **`frontend_build.zip`**.

---

## 2. Preparación del Backend (PHP)
El backend se sube casi completo, pero sin archivos innecesarios.

1.  Ve a la carpeta `sistema_s/backend/`.
2.  Selecciona ÚNICAMENTE estas carpetas y archivos:
    *   📁 `src/`
    *   📁 `public/`
    *   📁 `vendor/`
    *   📁 `config/`
    *   📁 `routes/`
    *   📁 `storage/`
    *   📄 `.env`
    *   📄 `.htaccess` (el que creamos para seguridad)
    *   📄 `composer.json`
3.  Comprímelos en un archivo llamado **`backend_files.zip`**.

---

## 3. Subida al Servidor (cPanel)

### A. Subir el Frontend
1.  Ingresa a tu cPanel -> **Administrador de Archivos**.
2.  Ubícate en la carpeta **`public_html/`** (raíz de tu dominio).
3.  **Limpia** los archivos antiguos (excepto la carpeta `backend` si ya existe).
4.  Sube `frontend_build.zip` y dale a **Extraer**.
5.  Asegúrate de que el archivo `index.html` esté directamente en `public_html/`.

### B. Subir el Backend
1.  Dentro de `public_html/`, entra a la carpeta **`backend/`**.
2.  Si hay archivos antiguos de "basura" (como `check_*.php`), bórralos.
3.  Sube `backend_files.zip` y dale a **Extraer**.
4.  **Configura el .env:**
    *   Edita el archivo `.env` del servidor.
    *   Coloca el `DB_DATABASE`, `DB_USERNAME` y `DB_PASSWORD` reales del hosting.
    *   Asegúrate de que `APP_ENV=production`.

---

## 4. Base de Datos (SQL)

1.  En tu **XAMPP local**, entra a `phpMyAdmin` y exporta tu base de datos actual en formato `.sql`.
2.  En el **cPanel**, entra a `phpMyAdmin`.
3.  Selecciona la base de datos de producción.
4.  Ve a la pestaña **Importar**, elige el archivo `.sql` y ejecuta.

---

## 5. Verificaciones Finales
*   Accede a `https://saunatropicalsicuani.com`.
*   Prueba el inicio de sesión.
*   Verifica que al realizar un cobro, solo aparezcan **Efectivo** y **Yape**.
*   Si el sistema no conecta, revisa que la carpeta `storage/` tenga permisos de escritura (**775** o **777**).

---
*Guía generada por Antigravity AI - 17 de Febrero, 2026*
