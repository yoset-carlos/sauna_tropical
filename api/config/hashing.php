<?php

declare(strict_types=1);

return [

    'driver' => 'bcrypt',

    'bcrypt' => [
        /*
         * Coste 10, no el 12 que trae Laravel por defecto.
         *
         * El legacy hashea con `password_hash($x, PASSWORD_DEFAULT)`, que en PHP 8
         * es bcrypt con coste 10. `password_verify()` acepta cualquier coste, así
         * que funcionalmente daría igual; se fija en 10 para que los hashes que
         * genere Laravel sean indistinguibles de los del legacy mientras ambos
         * sistemas convivan, y para que el harness de contrato —que compara el
         * prefijo `$2y$10$` del hash— no marque diferencia.
         */
        'rounds' => env('BCRYPT_ROUNDS', 10),
        'verify' => true,
        'limit' => null,
    ],

];
