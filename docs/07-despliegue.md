# Despliegue a producción

Guía para poner Laravel en el hosting. Escrita para ejecutarse **por SSH**, que
es lo que hay disponible.

**Contexto de la decisión:** Laravel pasa a servir la API y el legacy deja de
recibir tráfico. Sus ficheros **se quedan en el servidor**: no cuesta nada y es
la diferencia entre revertir en dos minutos o no poder.

---

## Antes de empezar

| Requisito | Cómo comprobarlo |
|---|---|
| PHP ≥ 8.2 | cPanel → MultiPHP Manager, o `php -v` por SSH |
| Composer | `composer --version`. Si no está, `curl -sS https://getcomposer.org/installer \| php` |
| Nadie usando el sistema | Al rotar el secreto, **todas las sesiones se cierran** |
| Ninguna caja abierta | Que los turnos estén cerrados antes de desplegar |

---

## 1. Subir el código

Desde tu máquina, **sin `vendor/` ni `node_modules/`** — se instalan en el servidor:

```bash
rsync -av --exclude 'vendor' --exclude 'node_modules' --exclude '.env' \
      --exclude 'storage/logs/*' --exclude 'tools/contract/.tmp' \
      api/ usuario@servidor:~/public_html/api/
```

Si prefieres un ZIP: comprime `api/` excluyendo esas carpetas, súbelo y
descomprímelo en `public_html/api/`.

## 2. Instalar dependencias en el servidor

```bash
cd ~/public_html/api
composer install --no-dev --optimize-autoloader
```

`--no-dev` deja fuera PHPUnit y el resto de herramientas de desarrollo.

## 3. Configurar el entorno

```bash
cp .env.produccion.ejemplo .env
nano .env
```

Rellena todo lo marcado con `<>`. Dos valores que hay que generar:

```bash
php artisan key:generate --show          # para APP_KEY
php -r "echo bin2hex(random_bytes(32));" # para JWT_SECRET
```

> **El `JWT_SECRET` debe ser el mismo que use el legacy** si vais a dejarlo
> accesible. Si el legacy queda apagado, da igual: pon uno nuevo.

## 3b. OPcache — el mayor factor de velocidad

Sin OPcache, PHP recompila cada fichero en cada peticion y Laravel carga
cientos. **Medido en el equipo de desarrollo:** `/health` pasó de **0,40 s a
0,033 s** al activarlo. Doce veces.

En cPanel suele venir activado. Compruébalo antes de dar por hecho que va lento:

```bash
php -r "var_dump(opcache_get_status(false)['opcache_enabled'] ?? false);"
```

Si no lo está, se activa desde cPanel → «Select PHP Version» → Extensions.

> En producción conviene `opcache.validate_timestamps=0`, que evita comprobar la
> fecha de cada fichero. Pero entonces **hay que vaciar la caché en cada
> despliegue** o seguirá sirviendo el código viejo. En desarrollo se deja a 1.

## 4. Permisos

```bash
chmod -R 775 storage bootstrap/cache
```

Sin esto Laravel no puede escribir logs ni caché y devuelve error 500.

## 5. Comprobar que arranca

```bash
curl -s https://adminsaunatropical.com/api/public/health
```

Debe responder `{"success":true,...,"data":{"status":"ok",...}}`.

Si da 500, mira `storage/logs/laravel.log`.

## 6. Subir el frontend

El build ya está hecho y apunta a la API nueva. Sube el contenido de
`frontend/dist/` a la raíz web (normalmente `public_html/`):

```bash
rsync -av frontend/dist/ usuario@servidor:~/public_html/
```

## 7. Probar

1. Entra a la web y **haz login**. Todos tendréis que volver a iniciar sesión.
2. Abre caja, registra un cobro, y cierra caja comprobando el arqueo a ciegas.
3. Mira que el detalle de una sesión antigua muestre su descuadre real.

---

## ⛔ Lo que NO debes hacer nunca

```bash
php artisan config:cache      # PROHIBIDO
```

`App\Utils\JWT` lee `$_ENV` directamente. Con la configuración cacheada `$_ENV`
queda vacío, la API firma con `'default_secret'` y **desconecta a todos**.
`AppServiceProvider` aborta el arranque si lo detecta, así que fallaría de forma
ruidosa — pero no llegues ahí.

`php artisan route:cache` **sí es seguro**: el fichero que genera es portable.

---

## Si algo va mal: revertir

**Ya no se revierte al legacy.** Este bloque decía cómo repuntar el frontend a
`backend/public`, y esa salida dejó de existir: los 90 endpoints se portaron, el
puente se retiró y desde entonces la API ha ganado permisos, validaciones de
cobro y facturación electrónica que el legacy no tiene. Volver a él no sería
retroceder una versión, sería servir un sistema distinto contra la misma base.

Revertir es desplegar el commit anterior:

```bash
# en tu máquina
git checkout <commit-anterior>
cd frontend && npm run build
rsync -av dist/ usuario@servidor:~/public_html/
``` La copia del valor original está en
`frontend/.env.production.bak-legacy`.

> **Ojo con las cajas abiertas al revertir.** Si alguien abrió caja con Laravel y
> volvéis al legacy, ese turno tiene columnas que el legacy no rellena
> (`total_ingresos_efectivo` y compañía) y su arqueo se recalcularía con la
> fórmula vieja. Conviene cerrar los turnos antes de revertir.

---

## Después del despliegue: qué esperar

**Los arqueos históricos cambiarán de aspecto.** Las 50 sesiones cerradas
mostrarán su descuadre real —el Yape de cada turno— en vez de 0,00. No es una
regresión: es el número que siempre debió verse. Avísalo al equipo.

**Los primeros cierres a ciegas probablemente no cuadren.** Es la primera vez que
se compara contra billetes contados de verdad. Los descuadres de los primeros
días son información sobre lo que llevaba pasando, no sobre los cajeros.

**Nadie podrá fichar.** El fichaje por PIN se retiró; nunca llegó a usarse.

---

## Correr el harness contra producción: NO

El harness **restaura la base de datos** antes de cada caso. Contra producción
borraría todo. Su guardarraíl comprueba que `api/.env` apunte a la base de QA y
aborta en caso contrario, pero la regla es simple: **el harness solo se ejecuta
en local**.
