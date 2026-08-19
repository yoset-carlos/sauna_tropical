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

## Las seis reglas que más caro cuesta ignorar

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

6. **`FACTURACION_ENABLED` se queda en `false` mientras pruebas.** Encendido, cada
   cobro emite una boleta electrónica REAL contra SUNAT, y un comprobante
   aceptado no se borra: se anula, con su resumen y su rastro. `ab.php` aborta si
   lo encuentra activado. Ver `docs/03-flujo-del-dinero.md`.

## Verificar los cambios

```bash
cd api/tools/contract && php ab.php --all    # 280 casos, compara legacy vs Laravel
cd api && php artisan test                   # 63 tests
cd api && php tools/contract/lint_tx.php     # respuestas dentro de transacciones
```

El harness compara el sistema viejo con el nuevo, **incluidos los efectos en base
de datos**. Cuando una diferencia sea intencionada, decláralas como
`desviaciones` en `manifest.php` con su justificación por escrito: se informan al
final de cada corrida para que nunca pasen inadvertidas.

## Estado

Migración de PHP vanilla (`backend/`) a Laravel (`api/`) completada: los 90
endpoints portados, el puente retirado. A partir de ahí se empezaron a **corregir**
cosas —sobre todo el arqueo de caja—, y cada corrección se declara como
divergencia deliberada. Lo que queda por arreglar está en
`docs/06-deuda-y-pendientes.md`.

Encima de eso se añadió la **emisión de boletas electrónicas a SUNAT** (régimen
NRUS), delegada en una API externa. Es funcionalidad nueva, no portada: vive en
rutas propias para no tocar ninguna respuesta que el harness fije, y va apagada
por defecto. El flujo está en `docs/03-flujo-del-dinero.md`; la referencia de la
API externa, en `facturacion/`.
