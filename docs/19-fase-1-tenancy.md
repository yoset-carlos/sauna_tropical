# Fase 1 de Laravel Tenancy

Rama `Sauna-tenant`, base `9da33cce8f0b8fdf8e29014ae9eaf7931e05f7e9` y cambios locales. Laravel 12, PHP CLI 8.3.30, MariaDB 10.11 y `stancl/tenancy` fijado en 3.10.1.

## Entorno local

La aplicación usa el modo de un solo local por defecto. Para trabajar con los dos locales de QA ya provisionados, abrir PowerShell en `api` y ejecutar en esa sesión:

```powershell
$env:APP_ENV = 'testing'
$env:TENANCY_ENABLED = 'true'
$env:TENANCY_CENTRAL_DATABASE = 'sauna_central_qa'
$env:TENANCY_CENTRAL_DOMAIN = 'sauna.test'
$env:TENANCY_DB_PREFIX = 'sauna_f1_'
$env:DB_HOST = '127.0.0.1'
$env:DB_PORT = '3306'
$env:DB_SOCKET = '(empty)'
$env:FACTURACION_HABILITADO = 'false'
php artisan tenants:list
php tools/contract/tenancy_fase1.php
```

Se usan las credenciales locales de MariaDB y el secreto JWT del entorno. La prueba genera una contraseña aleatoria, inicia sesión en ambos locales mediante el kernel HTTP y elimina los usuarios y productos de prueba al terminar. Las bases y los dominios permanecen disponibles. Para volver al modo anterior basta con cerrar esa sesión de PowerShell.

| Dominio registrado | Base de QA | Contenido |
| --- | --- | --- |
| sauna.test | sauna_central_qa | tenants, domains y migrations |
| norte.sauna.test | sauna_f1_norte | 13 migraciones, 44 tablas |
| sur.sauna.test | sauna_f1_sur | 13 migraciones, 44 tablas |

Para consultar el estado sin configurar DNS, ejecutar `php -d variables_order=EGPCS -S 127.0.0.1:8041 -t public public/index.php` en esa sesión. Desde otra consola se puede usar `curl.exe --resolve norte.sauna.test:8041:127.0.0.1 http://norte.sauna.test:8041/health`. Sustituir norte por sur para probar el segundo local. Ambos responden 200. Un subdominio desconocido debe devolver 404.

## Preparación de otra instalación local

Crear una base central vacía e independiente de DB_DATABASE y asignar su nombre a TENANCY_CENTRAL_DATABASE. La cuenta de desarrollo debe poder crear las bases operativas. Usar el mismo prefijo durante toda la vida de los locales. Desde `api`, con el modo activado y APP_ENV local o testing:

```powershell
php artisan migrate --path=database/central
php artisan locales:crear norte
php artisan locales:crear sur
php artisan tenants:migrate
```

El alta comprueba el identificador y la disponibilidad de la base, registra el local y ejecuta las migraciones antes de asociar el dominio. Repetir el comando reanuda las migraciones pendientes si ya existe la base vinculada. Si se interrumpe entre el registro y la creación de la base, el comando se detiene para revisar la asociación. Nunca reutilizar una base preexistente sin comprobar su procedencia.

Las migraciones de la central están en `api/database/central`. Las de los locales se mantienen en `api/database/migrations` para conservar la compatibilidad con los comandos y pruebas anteriores. Con el modo activo, ejecutar la migración central con su ruta explícita. El proveedor bloquea la aplicación del esquema operativo en la conexión central.

## Pruebas ejecutadas

- Repetición de las dos altas y las migraciones central y por local sin trabajo pendiente.
- Login y consulta de productos con identificadores iguales y datos distintos. Los tokens cruzados, ausentes y sin local recibieron 401. Los dominios central y desconocido recibieron 404 para las rutas operativas.
- Base inexistente y base de otro local asignada por error devolvieron 503. La solicitud posterior funcionó. Se verificó el retorno a la conexión central después de cada petición.
- Pruebas de compatibilidad en modo anterior con SQLite en memoria. Pasaron 95 pruebas y 352 aserciones.

## Alcance

Esta fase cubre la conexión operativa, el registro de dominios, la separación de credenciales JWT por local y el alta técnica por consola. Quedan pendientes el panel central, el primer administrador con contraseña temporal de 168 horas, el catálogo inicial, DNS y TLS, permisos de base por local, almacenamiento, caché y tareas por local. Los accesos y datos son de QA. Se requiere conciliación de inventario antes de migrar datos reales.

Composer añadió cuatro paquetes sin actualizar los existentes. La auditoría señaló 67 avisos en 13 dependencias anteriores. Revisarlos antes de un despliegue.
