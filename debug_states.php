<?php
require_once __DIR__ . '/backend/src/Utils/Database.php';
use App\Utils\Database;

$db = Database::getInstance();
$stmt = $db->query("SELECT id, codigo, estado, pagado_inicio, fecha_ingreso FROM ingresos WHERE id >= 110 ORDER BY id DESC");
$results = $stmt->fetchAll(PDO::FETCH_ASSOC);

foreach ($results as $r) {
    echo "ID: {$r['id']} | Codigo: {$r['codigo']} | Estado: {$r['estado']} | PagadoInicio: {$r['pagado_inicio']} | Fecha: {$r['fecha_ingreso']}\n";
}
?>
