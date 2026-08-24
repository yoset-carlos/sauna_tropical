<?php
/**
 * Reduce el logo maestro de MYN al tamaño en que se usa de verdad.
 *
 * El original mide 1254x1254 y pesa 657 KB. El botón flotante lo pinta a 28 CSS
 * px, así que 128 px cubre hasta pantallas de densidad 4x y baja el archivo a
 * unos 15 KB. Vale la pena regenerarlo desde el maestro y no recortar a ojo.
 *
 * Se ejecuta a mano cuando cambie la marca:
 *   php frontend/scripts/optimizar-logo.php
 */

$origen  = __DIR__ . '/../../docs/marca/logo-myn-1254.png';
$destino = __DIR__ . '/../public/logo-myn.png';
$lado    = 128;

$src = imagecreatefrompng($origen);
if ($src === false) {
    fwrite(STDERR, "No se pudo leer $origen\n");
    exit(1);
}

$dst = imagecreatetruecolor($lado, $lado);

// Sin estas tres líneas el logo sale con un cuadrado negro detrás:
// `imagecreatetruecolor` nace opaco y el alfa del original se pierde.
imagealphablending($dst, false);
imagesavealpha($dst, true);
imagefill($dst, 0, 0, imagecolorallocatealpha($dst, 0, 0, 0, 127));

// `imagecopyresampled` y no `imagescale`: es el que garantiza remuestreo
// bicúbico conservando el alfa en todas las compilaciones de GD.
imagecopyresampled($dst, $src, 0, 0, 0, 0, $lado, $lado, imagesx($src), imagesy($src));

imagepng($dst, $destino, 9);
imagedestroy($dst);
imagedestroy($src);

printf("%s — %d x %d — %.1f KB\n", basename($destino), $lado, $lado, filesize($destino) / 1024);
