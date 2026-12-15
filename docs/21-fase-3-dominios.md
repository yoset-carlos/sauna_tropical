# Fase 3 multitenant · MT-04 · Bloque 1

Rama Sauna-tenant. Alcance local según la secuencia M00 del [plan de Notion](https://www.notion.so/43036035b0e2815ab422d47fee169125).

## Dominios y orígenes

Con TENANCY_ENABLED activo, la API solo admite las rutas central/* en TENANCY_CENTRAL_DOMAIN. Cada local requiere un dominio registrado con la forma identificador.dominio-central. Para altas del panel se comprueba además el vínculo entre solicitud, dominio, local y estado Listo.

El navegador puede usar el mismo origen que la API. En local y testing se admite también el mismo protocolo y host con TENANCY_FRONTEND_PORT, cuyo valor por defecto es 5192 para el Vite de fase 2. El valor 0 desactiva esa excepción. VITE_TENANCY_API_PORT sigue indicando el puerto de la API, por ejemplo 8042. Los puertos cumplen funciones distintas.

El preflight OPTIONS comprueba el ámbito de la ruta, el registro del dominio, el origen, el método y los encabezados permitidos antes de dar permiso al navegador. No comprueba la disponibilidad de la base operativa. La petición real valida la conexión y la autenticación cuando corresponden. Las llamadas sin Origin conservan los controles de dominio y sesión. El modo de un solo local conserva el contrato CORS anterior.

## Reproducción

Con el entorno de QA de fase 1 en api, ejecutar php tools/contract/tenancy_fase3.php y php tools/contract/tenancy_fase1.php. La primera prueba espera el puerto de frontend 5192. La segunda agrega y retira datos sintéticos en Norte y Sur. Repetir la prueba móvil de fase 2 en Chrome para contrastar el bloqueo del navegador con el estado HTTP de la API.

## Seguimiento

Este bloque no define cambios de subdominio, suspensión, DNS ni TLS. Sigue pendiente la ampliación del catálogo opcional aprobada en MT03-Q08. La plantilla de fase 2 crea cuatro categorías y todavía no incluye ejemplos editables de productos, alquileres y servicios.
