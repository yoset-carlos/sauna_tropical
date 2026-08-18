<?php
declare(strict_types=1);

namespace {
    try {
        require_once __DIR__ . '/backend/src/Utils/Database.php';
        $db = \App\Utils\Database::getInstance();
        $stmt = $db->query("DESCRIBE boletas");
        while ($col = $stmt->fetch(\PDO::FETCH_ASSOC)) {
            echo "COLUMN: {$col['Field']}\n";
        }
    } catch (\Exception $e) {
        echo "ERROR: " . $e->getMessage();
    }
}
