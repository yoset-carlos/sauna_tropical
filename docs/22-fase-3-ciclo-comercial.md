# Fase 3 · Bloque 2 en curso

Primera implementación local de MT04-Q01 a Q07 en Sauna-tenant, según el [plan aprobado](https://www.notion.so/43036035b0e2815ab422d47fee169125).

## Uso en QA

Con la configuración de la fase 2, aplicar en api la migración central con php artisan migrate --path=database/central --force. Mantener el programador local con php artisan schedule:work. La tarea central:calendario se registra en local y testing cada minuto. La consulta del panel y las peticiones al local también recalculan plazos para evitar depender del programador. En desarrollo, configurar VITE_TENANCY_API_PORT como en la fase 2. Para una compilación multitenant se requiere VITE_TENANCY=true.

Abrir /central y elegir Suscripción en un alta que figure como Listo. Las instalaciones antiguas creadas solo por consola no se convierten en suscripciones automáticamente. El operador debe confirmar cada acción y documentar el motivo. El historial muestra los últimos 100 eventos por local. Las fechas se muestran en Lima.

- Activar prueba inicia 20 días, una sola vez. En configuración se impide iniciar ventas y nuevas cuentas. Los avisos del sistema se muestran dentro de la aplicación.
- Confirmar pago registra manualmente el plan y el importe. No contacta bancos ni procesa tarjetas. La referencia debe identificar de forma única el pago en toda la central. Un segundo envío con la misma referencia debe rechazarse. La revisión del registro evita procesar una acción sobre una pantalla obsoleta.
- Los pagos con período vigente o en tolerancia se calculan desde el vencimiento. Después de una suspensión por impago se calculan desde la reactivación, sin deuda por los días suspendidos. La implementación local usa meses y años calendario sin desbordamiento, ajustando al último día válido cuando corresponde. Falta ratificar las reglas de fin de mes, año bisiesto y cambios anticipados de plan.
- Suspender por seguridad bloquea el acceso hasta revisión manual y cambia la versión de sesión. Las demás suspensiones restringen las solicitudes operativas sin revocar la sesión. Laravel aplica la restricción en las nuevas peticiones. El frontend consulta el estado cada 15 segundos en el layout principal. Pueden aparecer respuestas 403 transitorias antes del cambio de vista.
- Cambiar subdominio mantiene la base, usuario e identificador del local. Los dominios anteriores quedan registrados para su recuperación exclusiva. Cada cambio revoca las sesiones anteriores. DNS y TLS son externos a la aplicación.
- El archivado automático requiere 90 días consecutivos por falta de pago. La fecha de revisión se calcula 12 meses después y no dispara borrado. Restaurar requiere la acción del operador y la confirmación de un pago válido.

## Evidencia y pendientes

Ejecutar php artisan test en el entorno de pruebas y los contratos tenancy_fase1.php y tenancy_fase3.php con el entorno de QA. La prueba de navegador frontend/tests/tenancy_fase2.cjs incluye tests/ciclo_comercial.cjs y usa recursos desechables de Laragon. Revisa suspensión, permisos de recepción, devolución de llaves anterior al corte, pagos duplicados, renovación tardía, rotación de sesiones, dominios y recuperación anual.

## Cierre durante la suspensión y exportaciones

La prueba de navegador usa dos procesos de PHP en los puertos 8042 y 8043 para competir por la misma cuenta en MariaDB. Se comprueban por separado el rol de recepción, los rechazos de consumos, extensiones y movimientos nuevos, la devolución de un alquiler con reposición única, el fin del servicio, un solo comprobante por S/ 35, el conteo y cierre sin diferencia, y el rechazo de una reapertura o segundo cierre. Chrome descarga PDF y Excel desde Reportes como administrador. La prueba comprueba la firma y el tamaño del archivo, sin comparar el diseño visual de cada celda.

## MT04-Q06 · Archivo y baja manual en Laragon

1. En el panel entrar a Suscripción del local archivado. Exportar datos del titular requiere verificar al destinatario e introducir dos veces una clave de al menos 14 caracteres. El ZIP AES-256 contiene archivos JSON por lotes de 1000 filas con campos seleccionados de clientes, productos, ingresos, boletas, consumos, servicios, sesiones de caja e inventario. No contiene tablas de usuarios ni credenciales. Entregar la contraseña por un canal separado. No se envía nada automáticamente.
2. Para una copia técnica, desde api usar php artisan central:archivo IDENTIFICADOR respaldo con la cuenta administrativa local y el entorno multitenant correcto. Se necesita la extensión ZIP con AES y mariadb-dump en PATH o la variable de proceso MYSQL_DUMP con la ruta del ejecutable. La consola solicita la clave dos veces e imprime la ruta privada del ZIP. El SQL contiene información sensible de la base operativa. No es el archivo del titular ni incluye la base central o archivos externos. Conservar la clave fuera del respaldo y validar la restauración antes de depender de él.
3. Transcurridos 12 meses desde el archivo, el operador puede revisar la retención, los contratos y el destino de las copias. Para autorizar la baja debe confirmar estos puntos, escribir el dominio, reautenticarse y consignar el motivo. La autorización es cancelable y caduca en 15 minutos. Si caduca, usar Cancelar baja antes de autorizar otra. Ninguna tarea programada elimina datos.
4. La segunda confirmación es manual en la consola administrativa local usando php artisan central:archivo IDENTIFICADOR eliminar. Requiere escribir ELIMINAR, un espacio y el dominio exacto. El comando comprueba la revisión, la vigencia, la relación con la solicitud, la identidad de la base y la reserva de subdominios. Se elimina la base operativa, se retiran los datos de contacto del alta y se conservan el historial central, el identificador y las reservas permanentes. El operador debe gestionar por separado los archivos y respaldos que ya se hayan entregado o extraído.
5. El DROP de MariaDB no comparte una transacción atómica con la central. Si hay una interrupción durante ese paso, mantener el local bloqueado, verificar físicamente ambas bases y conciliar el historial antes de recuperar o reintentar. La restauración comprueba que la base exista y corresponda al local.

No hay envío externo de avisos. Antes de producción faltan validar los permisos del alojamiento, tamaños y memoria con bases reales, la recuperación ante caída del servidor durante la baja y el tratamiento de copias externas. El entorno temporal de demostración es independiente de las pruebas destructivas.
