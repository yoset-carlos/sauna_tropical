# Fase 2 · Panel central de locales

Implementación local de [MT-03](https://www.notion.so/43636035b0e281b28a44e0e7cec83646) en Sauna-tenant. El modo de un solo local sigue como predeterminado. El panel muestra las solicitudes registradas por este flujo. No importa ni reclama los tenants de prueba creados por consola en fase 1.

## Preparación local

Usar el entorno multitenant de [fase 1](19-fase-1-tenancy.md) con una central dedicada, facturación desactivada y PHP con GD. Reservar las credenciales SQL de creación y migración para la consola administrativa. No incluirlas en el entorno web. En api, ejecutar con el entorno administrativo ya cargado.

~~~powershell
php artisan migrate --path=database/central --force
php artisan tenants:migrate --force
php artisan central:admin operador
php artisan schedule:work
~~~

El comando de operador solicita una contraseña oculta y confirmación. No existe un usuario predeterminado. La sesión central dura ocho horas como máximo. El panel conserva la sesión al recargar la misma pestaña y comprueba su vigencia con la API. El servidor revoca la sesión al salir, al cambiar la contraseña o al iniciar otra sesión. El programador procesa altas cada minuto en local y testing. Para una ejecución manual usar php artisan central:preparar.

En otra consola de api con la misma central, prefijo y dominio, pasar DB_USERNAME y DB_PASSWORD de una cuenta web con permisos de lectura y escritura de datos en la central y las bases autorizadas, sin permisos DDL. El administrador de SQL debe disponer los permisos para cada nuevo esquema. Evitar el uso compartido de configuración cacheada entre ambos procesos.

~~~powershell
php -d variables_order=EGPCS -S 127.0.0.1:8042 -t public public/index.php
~~~

En frontend, usar el mismo dominio para el API y la interfaz. Para desarrollo resolver sauna.test y los subdominios en 127.0.0.1. Registrar un dominio con Stancl no configura DNS ni TLS.

~~~powershell
$env:VITE_TENANCY_API_PORT='8042'
npm run dev -- --host 127.0.0.1 --port 5192
~~~

Abrir http://sauna.test:5192/central. En una compilación multitenant usar VITE_TENANCY=true para la identidad del local en la pantalla de acceso. Reservar HTTPS para cualquier entorno con credenciales reales.

## Operación y recuperación

1. Registrar el nombre, propietario, WhatsApp, usuario y subdominio. Ciudad, RUC, logo y categorías son opcionales. El logo se valida y recodifica en PNG. Se almacena con el registro central y solo se publica la identidad correspondiente al host solicitado.
2. Un cliente existente queda reservado para MT-13. Un local nuevo pasa por Pendiente y Preparando. Actualizar la lista para consultar el avance. El dominio operativo se publica junto con el estado Listo tras comprobar las migraciones, tablas esenciales, configuración y administrador.
3. Si falla, revisar el paso y la consola. Corregir y pulsar Reintentar. Si murió el proceso durante Preparando, usar php artisan central:preparar lima sustituyendo lima por el identificador. El bloqueo SQL evita dos preparaciones simultáneas. Un esquema ausente después de registrar el tenant, un esquema ajeno o DDL aplicado parcialmente requieren inspección manual. No borrar bases ni marcar migraciones como aplicadas para forzar el alta.
4. Verificar al destinatario y emitir la contraseña en Gestionar acceso. Copiar manualmente el mensaje a WhatsApp. Si se pierde, regenerarla explícitamente. La vigencia es de 604800 segundos desde cada emisión. El cambio obligatorio revoca el acceso provisional y requiere iniciar sesión de nuevo. El panel ya no puede regenerar la contraseña del dueño tras ese cambio.
5. La prueba comercial no se inicia. Efectivo y Yape se guardan activos, Plin y transferencia inactivos. La personalización y aplicación en todos los cobros quedan para los módulos de pagos. Las categorías opcionales no crean artículos, tarifas, cajas ni movimientos.

### Recuperación de acceso del administrador titular

En **Gestionar acceso → Restablecer contraseña**, confirma la identidad del titular y su WhatsApp registrado. Envía manualmente la clave temporal que muestra el panel. La clave vence a las 24 horas y obliga al titular a elegir una nueva contraseña con su mismo usuario. Emitirla invalida sus sesiones anteriores y registra la acción en el historial del local sin incluir la contraseña. El plazo de 7 días del primer acceso sigue vigente para el alta inicial.

Antes de habilitar la recuperación en un local existente, aplica la migración operativa que añade `usuarios.temporal_vence` con `tenants:migrate` para ese local. La conexión web del panel necesita acceso a la central del local, permiso para escribir en `historial_local` y permiso para actualizar la cuenta del titular en la base operativa. La actualización y el registro se confirman en la misma transacción de MariaDB.

## Verificación

El guion frontend/tests/tenancy_fase2.cjs usa Chrome, Node, playwright-core y MariaDB local con acceso administrativo de QA en 127.0.0.1. MYSQL_QA y PLAYWRIGHT_CORE permiten indicar las rutas de los ejecutables o módulos. Requiere puertos 8042 y 5192 libres. Crea bases con prefijo aleatorio, un operador sintético y una cuenta SQL web limitada. Los elimina al terminar. Ejecutar desde frontend con node tests/tenancy_fase2.cjs.

## Fase 2 cerrada en Laragon · Sauna-tenant
**Cierre local de QA del 14 de diciembre de 2026.** El panel permite registrar y preparar locales nuevos, reservar clientes existentes para MT-13 y emitir el primer acceso del propietario con cambio obligatorio y vigencia de 168 horas. No se inicia la prueba comercial. Este balance actualiza el estado de implementación descrito en las notas de diseño anteriores.

**MT03-T06 a T08 · Recuperación.** Se interrumpió el proceso PHP en cinco puntos de una misma alta sintética. Los cortes ocurrieron después de crear la base, tras añadir la primera columna de primer acceso, tras crear el índice único, durante la carga del catálogo y después de confirmar la carga antes de publicar el dominio. La prueba inicial detectó que un ALTER ya confirmado impedía reintentar. Se corrigió la migración para verificar columnas e índice y aplicar solo lo pendiente. Los cinco cortes mantuvieron el dominio sin publicar. La carga incompleta se revirtió. La reanudación conservó la configuración personalizada y el hash del usuario, con un dominio, un administrador, tres roles, cuatro categorías, cero productos y todas las migraciones registradas.

**MT03-T09 · Permisos locales.** Dos cuentas temporales separadas en MariaDB de Laragon. El ejecutor creó y migró la base dentro de los esquemas de QA autorizados. La cuenta web pudo insertar y actualizar datos. MariaDB rechazó CREATE DATABASE, ALTER TABLE y DROP DATABASE para esa cuenta. Las cuentas y bases de esta prueba se retiraron al terminar.

**Regresión.** Pasaron Laravel con 95 pruebas y 352 aserciones, el aislamiento Norte y Sur y el recorrido móvil en Chrome hasta el primer acceso y el dashboard. Evidencia reproducible en `api/tools/contract/tenancy_cortes.cjs`, `api/tools/contract/tenancy_corte.php`, `frontend/tests/tenancy_fase2.cjs` y `docs/20-fase-2-panel-central.md`.

**Antes del despliegue.** Carlos confirmó que todavía no ha elegido alojamiento. Repetir allí la validación de permisos efectivos, separación de secretos, ejecución programada, DNS y TLS. El cierre cubre las condiciones ensayadas en Laragon. No certifica producción ni autoriza migrar clientes reales.

Desde api, ejecutar node tools/contract/tenancy_cortes.cjs con MYSQL_QA apuntando a mysql.exe de Laragon. El guion presupone MariaDB local en 127.0.0.1 puerto 3306 con root de QA sin clave. Usa root solo para el montaje, la inspección y la limpieza. Cada corte termina el proceso PHP con código 86 tras una sentencia confirmada o dentro de una transacción. No simula una caída del motor de base de datos. La recuperación automática de DDL parcial se probó en la migración de primer acceso. Otras migraciones interrumpidas requieren revisar su estado antes de reintentar.
