# Contexto del sistema — Sauna Tropical

Esta carpeta existe para que **Claude entienda el negocio y el sistema sin que
haya que explicarlo en cada conversación**. Está escrita para ser cargada como
contexto, así que prioriza hechos verificables —nombres exactos de tabla,
columna y endpoint— sobre la prosa.

## Cómo leerlo

| Fichero | Qué contiene | Léelo cuando… |
|---|---|---|
| [01-negocio.md](01-negocio.md) | Qué es el negocio, vocabulario, roles, tarifas | necesites entender **qué significa** algo |
| [02-arquitectura.md](02-arquitectura.md) | Las tres bases de código, cómo viaja una petición, cómo se verifica | vayas a **tocar código** |
| [03-flujo-del-dinero.md](03-flujo-del-dinero.md) | El recorrido central: ingreso → consumos → cobro → boleta → caja | trabajes en **cualquier cosa con dinero** |
| [04-flujos-secundarios.md](04-flujos-secundarios.md) | Reservas, asistencia, solicitudes, inventario, reportes | toques uno de esos módulos |
| [05-modelo-de-datos.md](05-modelo-de-datos.md) | Las 27 tablas, cuáles están muertas, columnas trampa | escribas **cualquier SQL** |
| [06-deuda-y-pendientes.md](06-deuda-y-pendientes.md) | Qué está roto, qué está dormido, qué decidir | vayas a **priorizar trabajo** |
| [07-despliegue.md](07-despliegue.md) | Pasos y comandos para subir a producción, y cómo revertir | vayas a **desplegar** |
| [08-facturacion-electronica.md](08-facturacion-electronica.md) | Boletas SUNAT: cómo se acopla al cobro, estados, no emitir dos veces | toques la **facturación electrónica** |
| [09-entorno-local.md](09-entorno-local.md) | Qué sirve qué en desarrollo: es Laragon, no XAMPP, pese a la ruta | montes o arregles el **entorno local** |

## Reglas de esta carpeta

1. **Cada afirmación es verificable.** Si un dato salió de consultar la base o
   de ejecutar código, se dice. Si es una suposición, se marca como tal.
2. **Los problemas van marcados aparte**, en bloques `> ⚠️`, nunca mezclados con
   la explicación de cómo funciona algo. Primero qué hace, después qué falla.
3. **Los números tienen fecha.** Los recuentos de filas y porcentajes se midieron
   sobre el snapshot de QA en agosto de 2026. Si algo depende de un número,
   vuelve a medirlo antes de decidir.

## Lo que NO está aquí

- **`api/tools/contract/HALLAZGOS.md`** — el registro detallado de cada
  landmine encontrado durante la migración, con su reproducción exacta. Estos
  documentos resumen y enlazan; aquel es la fuente.
- **`api/README.md`** — configuración de Laravel que no se puede tocar a la
  ligera, y por qué.
- **`api/tools/contract/README.md`** — cómo funciona el harness A/B.

## Estado del proyecto, en una línea

El backend PHP vanilla (`backend/`) fue migrado por completo a Laravel
(`api/`) siguiendo un patrón strangler. Los 90 endpoints están portados, el
puente se retiró y la suite de contrato compara ambos lados en 280 casos. A
partir de ahí se empezaron a **corregir** cosas, y cada corrección se declara
como divergencia deliberada. Ver [06-deuda-y-pendientes.md](06-deuda-y-pendientes.md).
