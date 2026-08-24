# Herramientas de contrato

Aquí vivía el **harness A/B**: ejecutaba el sistema anterior (`backend_qa/`) y la
API de Laravel contra la misma base de datos, caso por caso, y comparaba
respuesta HTTP y efectos en base. 303 casos.

Se retiró cuando se eliminó la copia del legacy. Sin sistema anterior no hay con
qué comparar, y mantener el andamiaje habría sido peor que quitarlo: un comando
de `CLAUDE.md` que falla siempre acaba ignorándose, y con él se ignora el resto.

**Lo que aquel harness dejó escrito está en
[`docs/10-divergencias-con-el-legacy.md`](../../../docs/10-divergencias-con-el-legacy.md)**:
las 76 divergencias deliberadas, cada una con su motivo. Esa era la parte que
importaba. El detalle largo de lo que encontró la migración sigue en
[`HALLAZGOS.md`](HALLAZGOS.md).

## Lo que queda, y sigue haciendo falta

Tres de las cuatro herramientas nunca necesitaron el sistema viejo, y dos de
ellas cubren justo lo que el harness A/B era **estructuralmente incapaz** de ver:
restauraba la base entre caso y caso y lanzaba las peticiones de una en una, así
que era ciego a todo fallo que solo aparece con peticiones simultáneas. El
navegador dispara media docena nada más cargar una página.

| Herramienta | Qué comprueba |
|---|---|
| `lint_tx.php` | Que ningún camino de error salga con `return` dentro de una transacción. Análisis estático sobre `api/app`, sin base de datos ni servidor. |
| `concurrencia.php` | Que la API aguante peticiones simultáneas. Nació de un fallo real: sin `Env::disablePutenv()`, phpdotenv filtraba variables entre hilos de Apache y más de la mitad de las peticiones respondían 500. En serie salían 20 doscientos seguidos, y el problema era invisible hasta abrir la aplicación de verdad. |
| `doble_cobro.php` | Que dos cobros simultáneos de la misma cuenta no pasen los dos. |
| `snapshot.php` | Crea y restaura `sauna_qa`, la base de usar y tirar que usan las dos anteriores. |

## Uso

```bash
cd api && php tools/contract/lint_tx.php    # no necesita nada más

cd api/tools/contract
php snapshot.php --restaurar                # deja `sauna_qa` en un estado conocido
php concurrencia.php                        # 20 peticiones simultáneas por ruta
php concurrencia.php --n=30                 # más presión
php doble_cobro.php
```

`snapshot.php --crear` regenera `snapshot.sql` volcando `sauna_tropical` y
anonimizándolo. Hazlo cuando cambie el esquema; si no, las herramientas restauran
una base anterior a la migración y fallan por una razón que no es la que estás
buscando.

## Aislamiento

`concurrencia.php` y `doble_cobro.php` escriben, y escriben de verdad. Trabajan
siempre contra **`sauna_qa`**, que se borra y se recrea sin piedad. La base de
desarrollo, `sauna_tropical`, solo se lee, y solo para crear el snapshot.

| | Base de datos | Servido en |
|---|---|---|
| Desarrollo (tuyo) | `sauna_tropical` | `/sistema_s/api/public` |
| Herramientas (QA) | `sauna_qa` | `/sistema_s/api/public` |

Las dos bases están en `config.php` y no se pasan por parámetro a propósito:
apuntar esto a la base equivocada no da un error, da una base vacía.
