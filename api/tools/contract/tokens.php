<?php
/**
 * Tokens de QA para las herramientas de contrato.
 *
 * Vivían en `manifest.php`, que se fue con el harness A/B. `doble_cobro.php` los
 * necesita —`/checkout` exige rol desde [A3]— y tener una segunda copia del JWT
 * repartida por los scripts es exactamente el problema que este archivo evita.
 *
 * Los tres expiran en 2036 a propósito: con una caducidad normal las
 * herramientas dejarían de funcionar solas, y el fallo aparecería como un 401
 * inexplicable meses después de que alguien las tocara por última vez.
 *
 * Solo valen contra `sauna_qa`. No son credenciales de nada real.
 *
 * ── Si hay que rehacerlos ───────────────────────────────────────────────────
 *
 * Se firmaban con el secreto del sistema anterior, que ya no está. Ahora se
 * generan con el de la API, y hay que CARGAR EL `.env` A MANO: `App\Utils\JWT`
 * lee `$_ENV['JWT_SECRET']` directamente (regla 1 de `CLAUDE.md`) y en la
 * consola ese array está vacío, así que sin esto firma con `'default_secret'` y
 * sale un token que la API rechaza con 401 en vez del 403 que se esperaba.
 *
 *   php -r 'require "api/vendor/autoload.php";
 *           foreach (file("api/.env", FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $l) {
 *               if ($l[0] === "#" || !str_contains($l, "=")) continue;
 *               [$k, $v] = explode("=", $l, 2);
 *               $_ENV[trim($k)] = trim($v);
 *           }
 *           echo App\Utils\JWT::encode(["sub"=>1], 10*365*24*3600);'
 */

declare(strict_types=1);

/** Usuario 1 (admin), ADMINISTRADOR. El que puede todo. */
const TOKEN_QA = 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOjEsInVzZXJuYW1lIjoiYWRtaW4iLCJyb2xlcyI6WyJBRE1JTklTVFJBRE9SIl0sImlhdCI6MTc4NjU0MjYyNiwiZXhwIjoyMTAxOTAyNjI2fQ.TDXmJ3gmeUmQ74LWPgAYI4XLIAY2dcif38xJqwxwQYU';

/**
 * Usuario 2 (jimena), cuyo único rol activo es COCINA. Sirve para comprobar que
 * un no administrador recibe 403 donde debe.
 */
const TOKEN_QA_SIN_ROL = 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOjIsInVzZXJuYW1lIjoiamltZW5hIiwicm9sZXMiOlsiQ09DSU5BIl0sImlhdCI6MTc4NjU5MzY4NSwiZXhwIjoyMTAxOTUzNjg1fQ.CdjJP-PBsV3EJ6otp2Uy9IACGkR39tbaN97eGRS7sxU';

/**
 * Usuario 9 (liz), RECEPCIONISTA + COCINA y sin ADMINISTRADOR: el perfil con más
 * peso de los que NO deben poder anular un ingreso.
 *
 * `Rol::tiene()` consulta la BASE, no el claim `roles` del token, así que lo
 * único que importa aquí es el `sub`.
 */
const TOKEN_QA_RECEPCION = 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOjksInVzZXJuYW1lIjoibGl6Iiwicm9sZXMiOlsiUkVDRVBDSU9OSVNUQSIsIkNPQ0lOQSJdLCJpYXQiOjE3ODcxMTMwOTAsImV4cCI6MjEwMjQ3MzA5MH0.aRExrgTPrhXdrzmW_t5-3jQJGOQxfVvUYtJZVuJFuV0';
