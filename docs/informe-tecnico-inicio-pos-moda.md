# Informe técnico: adaptación del inicio de POS Moda

Fecha: 6 de noviembre de 2026

## Alcance y fuentes

Se comparó el código del inicio de `C:\Users\Lenovo\Desktop\sisteemas_facturacion\pos-moda` con el inicio del proyecto actual. La referencia es una aplicación HTML/CSS/JavaScript con servidor Node y datos locales; el destino utiliza React, TypeScript, Vite, React Query y una API PHP. Este informe describe la estructura y los datos verificados en código; no acredita por sí solo una comparación visual en navegador.

## Inicio de referencia

`public/assets/app.js`, función `montarInicio` (aprox. líneas 811–1103), genera:

1. Saludo personalizado, fecha y estado de caja, con accesos a Nueva venta, Caja, Catálogo y Reportes.
2. Cuatro tarjetas independientes: ventas de hoy, ticket promedio de hoy, ventas del mes y stock disponible. La primera se destaca en naranja; se muestran notas, comparaciones, minigráficos o medidor según disponibilidad.
3. Tres filas de dos paneles, con proporción 2:1 en escritorio: ventas de 14 días y medios de pago; ventas por hora y «Ahora mismo»; productos más vendidos y «Por reponer». Incluye estados vacíos y vistas tabulares de gráficos.
4. Pie explicativo sobre la procedencia de las cifras.

La hoja `public/assets/styles.css` define IBM Plex Sans y Mono, color principal `#f07b3f`, fondo y tarjetas `#fbfeff`, texto `#08181d`, bordes `#e1eaed`, esquinas suaves y sombras discretas. Las tarjetas tienen separación de 1 rem. Hasta 900 px los gráficos pasan a una columna y las tarjetas a dos; hasta 480 px las tarjetas y accesos se adaptan al ancho disponible. La referencia también tiene tema oscuro y contempla reducción de movimiento.

## Proyecto actual

La pantalla es `frontend/src/pages/DashboardPage.tsx`, accesible en `/dashboard`. Consulta `/dashboard/metrics` con React Query y actualiza cada 30 segundos. Incluye indicadores de personas dentro, ingresos, productos y caja; gráfico de desglose; temporizadores y gestión de solicitudes con comportamiento dependiente del rol. La navegación se define en `frontend/src/components/layout/navegacion.ts`.

`api/app/Http/Controllers/DashboardController.php` devuelve, entre otros, ingresos por medio de pago, personas y cuentas activas, servicios activos, productos con stock bajo, solicitudes, desglose de entradas/servicios/productos y estado de caja, más `chart_data`. Algunos importes están asociados a la sesión de caja activa; deben conservar su significado real y no presentarse como cifras históricas de ventas sin verificar el origen.

## Guía de adaptación

- Mantener la ruta y las consultas existentes, permisos por rol, temporizadores, solicitudes, estados de carga/error y acciones operativas. Adaptar accesos a rutas existentes y autorizadas del sistema de sauna.
- Reproducir la jerarquía visual de la referencia: saludo y accesos, cuatro tarjetas individuales con primera tarjeta destacada, paneles 2:1, estilo naranja y espaciado coherente; preservar legibilidad y tema oscuro del destino.
- Utilizar únicamente métricas disponibles con etiquetas fieles a su significado. Los cálculos de ticket, ventas mensuales, series por hora y ranking de productos requieren datos o endpoints específicos: no sustituirlos por valores inventados. Cuando no existan datos suficientes, usar un estado explícito o conservar un panel funcional equivalente.
- Asegurar que los accesos respeten permisos; comprobar pantalla en escritorio y móvil, navegación por teclado, estados vacíos y carga/error. Comparar ambos inicios en navegador y registrar diferencias pendientes.

## Limitaciones

La aplicación fuente y el destino tienen dominios y modelos de datos diferentes (tienda y sauna). La fidelidad visual no implica que las métricas o funciones del POS existan en el sistema actual. La validación visual y funcional corresponde a la revisión posterior de la implementación.
