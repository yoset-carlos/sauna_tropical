# Entorno local: Laragon

**El entorno de desarrollo es Laragon. XAMPP ya no se usa.**

La ruta `C:\xampp\htdocs\sistema_s` es solo el sitio donde vive el proyecto: no
implica que XAMPP intervenga. Ni su Apache ni su MySQL están en juego.

## Qué sirve qué

| Pieza | Quién | Detalle |
|---|---|---|
| Apache (puerto 80) | Laragon | `C:\laragon\bin\apache\httpd-2.4.66-…` |
| MariaDB (puerto 3306) | Laragon | 10.11.18 · contiene `sauna_tropical` y `sauna_qa` |
| PHP | Laragon | 8.3.30 como módulo de Apache |

`sql_mode` de este MariaDB: `NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION`
— **idéntico al de producción**, que es lo que replica `api/config/database.php`
con su clave `modes`. Las tres columnas GENERATED (`ingresos.total`,
`ingresos.total_personas`, `consumos.total`) están intactas.

## Cómo llega Apache al proyecto

El proyecto está fuera del docroot de Laragon (`C:\laragon\www`), así que hay un
alias en `C:\laragon\etc\apache2\sites-enabled\00-default.conf`:

```apache
Alias /sistema_s "C:/xampp/htdocs/sistema_s"
<Directory "C:/xampp/htdocs/sistema_s">
    Options Indexes FollowSymLinks
    AllowOverride All
    Require all granted
</Directory>
```

Gracias a eso siguen valiendo las URLs de siempre:

| | |
|---|---|
| Backend de desarrollo | `http://localhost/sistema_s/backend/public` |
| Backend de QA (lado A del harness) | `http://localhost/sistema_s/backend_qa/public` |
| API Laravel (lado B) | `http://localhost/sistema_s/api/public` |

El vhost `auto.sistema_s.test.conf` también se reapuntó a esta ruta, pero el
dominio `sistema_s.test` no resuelve ahora mismo; usa `localhost/sistema_s/…`.

## Dos trampas que ya nos costaron una sesión

### 1. Había una copia obsoleta del proyecto

`C:\laragon\www\sistema_s` era una **copia del 10/08 21:17**, sin nada del trabajo
reciente, y era la que Apache servía. Está renombrada a
`sistema_s_OBSOLETO_20260810`. Si algún día `localhost/sistema_s` devuelve algo
raro, lo primero es comprobar que no haya reaparecido una segunda copia.

### 2. El `AddHandler` de cPanel rompe PHP en local

Los `.htaccess` de `*/public/` llevaban:

```apache
AddHandler application/x-httpd-ea-php82 .php .php8 .phtml
```

Es una directiva de cPanel/EasyApache. Fuera de ese entorno Apache no conoce ese
handler y **sirve los `.php` como texto plano**, exponiendo el código fuente
completo. Está eliminada de los tres archivos.

En cPanel la versión de PHP se fija desde **MultiPHP Manager**, que escribe esa
línea por su cuenta en el `.htaccess` de la cuenta. No hace falta versionarla, y
llevarla dentro es peligroso: basta con que alguien sirva el proyecto fuera de
cPanel para publicar el código.

> Al desplegar: revisa que MultiPHP Manager tenga la cuenta en PHP 8.2 y que
> `/health` responda JSON. Si devolviera el código de `index.php`, es este tema.

## Reiniciar Apache

Apache no corre como servicio de Windows, así que `httpd -k restart` falla con
«No installed service named "Apache2.4"». Y `laragon.exe reload` lo detiene sin
volver a levantarlo. Lo que sí funciona:

```bash
taskkill //F //IM httpd.exe
cd "C:/laragon/bin/apache/httpd-2.4.66-260223-Win64-VS18"
./bin/httpd.exe -d "C:/laragon/bin/apache/httpd-2.4.66-260223-Win64-VS18"
```

O el botón de reiniciar de la interfaz de Laragon.

## Si Apache no está disponible

El harness puede correr contra el servidor propio de PHP, con ambos lados
levantados igual para que la comparación siga siendo justa:

```bash
cd backend_qa/public && php -S 127.0.0.1:8801 index.php     # lado A
cd api && php artisan serve --port=8802                      # lado B
cd api/tools/contract && php ab.php --all --a=http://127.0.0.1:8801 --b=http://127.0.0.1:8802
```

Es además bastante más rápido: la suite baja de ~600 s a ~270 s.

## Smoke test del frontend contra Laravel

La lista de verificación de cada fase de la migración pide probar los endpoints
recién migrados **con el frontend real**, no solo con el harness. Para eso hay
que apuntar la SPA a la API nueva:

```bash
echo VITE_API_URL=http://localhost/sistema_s/api/public > frontend/.env.local
```

Reinicia el servidor de desarrollo después (Vite lee los `.env` al arrancar) y
**borra el archivo al terminar**. Es importante: `api/.env` apunta a
`DB_DATABASE=sauna_qa`, la base desechable que el harness **borra y recrea en
cada caso**. Dejar el `.env.local` puesto significa trabajar sobre datos que
desaparecen en la siguiente corrida de `ab.php`.

Como la SPA corre en el puerto 5180 y la API en el 80, el navegador manda
*preflight* `OPTIONS` antes de cada llamada. El harness no lo hace, así que ese
camino solo se prueba aquí.

### Concurrencia

El harness ejecuta los casos de uno en uno —tiene que hacerlo, porque restaura
la base entre caso y caso— y por eso no ve los fallos que solo aparecen con
peticiones simultáneas. Ya se coló uno por ese hueco (ver `Env::disablePutenv()`
en `api/bootstrap/app.php`). La comprobación específica:

```bash
cd api/tools/contract && php concurrencia.php --n=30
```
