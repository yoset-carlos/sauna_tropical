# Sauna Tropical

Sistema de gestión de un sauna en Perú: control de entradas, consumos, cobro con
boleta y arqueo de caja por turnos.

## Antes de tocar nada, lee `docs/`

La carpeta [`docs/`](docs/) existe precisamente para no tener que explicar el
negocio en cada conversación. Empieza por [`docs/README.md`](docs/README.md), que
indexa el resto.

**Mínimo imprescindible según lo que vayas a hacer:**

| Vas a… | Lee antes |
|---|---|
| tocar cualquier cosa con dinero | `docs/03-flujo-del-dinero.md` |
| escribir SQL | `docs/05-modelo-de-datos.md` |
| tocar código | `docs/02-arquitectura.md` |
| priorizar trabajo | `docs/06-deuda-y-pendientes.md` |
| tocar la facturación electrónica | `docs/08-facturacion-electronica.md` |

## Las cinco reglas que más caro cuesta ignorar

1. **`php artisan config:cache` está prohibido.** `App\Utils\JWT` lee
   `$_ENV['JWT_SECRET']` directamente; con la configuración cacheada `$_ENV` queda
   vacío, la API firma con `'default_secret'` y **se desconecta a todo el mundo**.
   `AppServiceProvider` aborta el arranque si detecta ese estado.

2. **Nunca escribas las columnas GENERATED:** `ingresos.total`,
   `ingresos.total_personas`, `consumos.total`. MySQL las calcula; incluirlas en un
   INSERT o UPDATE falla.

3. **Siete tablas están muertas y dos de ellas tienen datos dentro**
   (`categorias`, `configuracion_sistema`). Comprueba en
   `docs/05-modelo-de-datos.md` antes de consultar una tabla que no conozcas.

4. **`Db` y `DB` colisionan.** PHP no distingue mayúsculas en los alias, así que
   `use App\Support\Db;` junto a `use Illuminate\Support\Facades\DB;` es error
   fatal. Escribe la fachada completa:
   `\Illuminate\Support\Facades\DB::transaction(...)`.

5. **MySQL no está en modo estricto.** Lo que no cabe en una columna se trunca en
   silencio. Varios bugs de datos del sistema nacen justo de ahí.

## Verificar los cambios

```bash
cd api && php artisan test                   # 83 pruebas
cd api && php tools/contract/lint_tx.php     # respuestas dentro de transacciones
cd frontend && npm run build                 # typecheck y build
```

Y cuando toques cobro, caja o cualquier cosa que escriba bajo carga:

```bash
cd api/tools/contract
php snapshot.php --restaurar                 # deja `sauna_qa` en un estado conocido
php concurrencia.php                         # 20 peticiones simultáneas por ruta
php doble_cobro.php                          # dos cobros a la vez de la misma cuenta
```

Estas dos últimas cubren lo que ninguna prueba en serie puede ver. Nacieron de
fallos reales: phpdotenv filtrando variables entre hilos de Apache, y el
correlativo de boleta calculado sin bloqueo.

## Estado

Un solo backend: **`api/`** (Laravel). El sistema anterior en PHP vanilla se
eliminó junto con su copia de QA y con el arnés A/B que los comparaba.

Lo que aquel arnés dejó escrito —las **76 divergencias deliberadas** entre el
sistema nuevo y el viejo, cada una con su motivo— está en
`docs/10-divergencias-con-el-legacy.md`. Es la respuesta a preguntas del tipo
«¿por qué el cobro devuelve 422 si antes pasaba?». El detalle largo de la
migración sigue en `api/tools/contract/HALLAZGOS.md`.

Lo que queda por arreglar está en `docs/06-deuda-y-pendientes.md`.
