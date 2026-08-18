<?php
// backend/public/index.php
declare(strict_types=1);

date_default_timezone_set('America/Lima');

require_once __DIR__ . '/../vendor/autoload.php';

use App\Utils\Response;
use Dotenv\Dotenv;

// Cargar variables de entorno
$dotenv = Dotenv::createImmutable(__DIR__ . '/..');
$dotenv->safeLoad();

ini_set('display_errors', '1');
ini_set('display_startup_errors', '1');
error_reporting(E_ALL);

// Configuración de CORS
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-Auth-Token");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Enrutador básico
// Enrutador básico
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$scriptDir = dirname($_SERVER['SCRIPT_NAME']);
// Normalizar slashes para Windows/Unix
$scriptDir = str_replace('\\', '/', $scriptDir);

// Si la URI empieza con el directorio del script, lo quitamos para obtener la ruta relativa
if (strpos($uri, $scriptDir) === 0) {
    $uri = substr($uri, strlen($scriptDir));
}
// Asegurar que empiece con slash y quitar slash final si existe (excepto si es solo /)
if (empty($uri) || $uri[0] !== '/') {
    $uri = '/' . $uri;
}
if ($uri !== '/' && substr($uri, -1) === '/') {
    $uri = substr($uri, 0, -1);
}
// Normalizar barras dobles
$uri = preg_replace('#/+#', '/', $uri);
if (empty($uri) || $uri[0] !== '/') {
    $uri = '/' . $uri;
}

if ($uri === '/health') {
    Response::success(['status' => 'ok', 'timestamp' => time()]);
} elseif ($uri === '/auth/login' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\AuthController();
    $controller->login();
} elseif ($uri === '/auth/login-pin' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\AuthController();
    $controller->loginWithPin();
} elseif ($uri === '/dashboard/metrics' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\DashboardController();
    $controller->getMetrics();
} elseif ($uri === '/clientes/search' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\ClientesController();
    $controller->search();
} elseif ($uri === '/clientes/consultar-dni' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\ClientesController();
    $controller->consultarDni();
} elseif ($uri === '/clientes/buscar-dni' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\ClientesController();
    $controller->findByDni();
} elseif ($uri === '/clientes' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\ClientesController();
    $controller->store();
} elseif ($uri === '/tarifas' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\IngresosController();
    $controller->getTarifas();
} elseif ($uri === '/tarifas' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\IngresosController();
    $controller->storeTarifa();
} elseif ($uri === '/tarifas/update' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\IngresosController();
    $controller->updateTarifa();
} elseif ($uri === '/tarifas/delete' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\IngresosController();
    $controller->deleteTarifa();
} elseif ($uri === '/ingresos/activos' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\IngresosController();
    $controller->getActivos();
} elseif ($uri === '/ingresos/check-status' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\IngresosController();
    $controller->checkStatus();
} elseif ($uri === '/ingresos' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\IngresosController();
    $controller->store();
} elseif ($uri === '/ingresos/agregar-personas' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\IngresosController();
    $controller->addPersonas();
} elseif ($uri === '/consumos' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\ConsumosController();
    $controller->store();
} elseif ($uri === '/consumos/timer' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\ConsumosController();
    $controller->getTimer();
} elseif ($uri === '/consumos/extender' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\ConsumosController();
    $controller->extender();
} elseif ($uri === '/ingresos/timers' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\ConsumosController();
    $controller->listTimersByIngreso();
} elseif ($uri === '/timers/activos' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\ConsumosController();
    $controller->getAllActiveTimers();
} elseif ($uri === '/reportes/ventas-diarias' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\ReporteController();
    $controller->getVentasDiarias();
} elseif ($uri === '/reportes/productos-vendidos' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\ReporteController();
    $controller->getProductosVendidos();
} elseif ($uri === '/reportes/detalle-movimientos' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\ReporteController();
    $controller->getDetalleMovimientos();
} elseif ($uri === '/reportes/metodos-pago' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\ReporteController();
    $controller->getResumenMetodosPago();
} elseif ($uri === '/reportes/gerencial' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\ReporteController();
    $controller->getGerencial();
} elseif ($uri === '/consumos/reserva' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\ConsumosController();
    $controller->listByReserva();
} elseif ($uri === '/consumos' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\ConsumosController();
    $controller->listByIngreso();
} elseif ($uri === '/productos' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\ProductoController();
    $controller->index();
} elseif ($uri === '/productos' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\ProductoController();
    $controller->store();
} elseif ($uri === '/productos/update' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\ProductoController();
    $controller->update();
} elseif ($uri === '/productos/ajuste-stock' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\ProductoController();
    $controller->ajustarStock();
} elseif ($uri === '/productos/delete' && ($_SERVER['REQUEST_METHOD'] === 'POST' || $_SERVER['REQUEST_METHOD'] === 'DELETE')) {
    $controller = new \App\Controllers\ProductoController();
    $controller->delete();
} elseif ($uri === '/productos/alertas' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\ProductoController();
    $controller->getAlertasStock();
} elseif ($uri === '/categorias' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\ProductoController();
    $controller->getCategorias();
} elseif ($uri === '/recursos' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\RecursoController();
    $controller->index();
} elseif ($uri === '/recursos/disponibilidad' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\RecursoController();
    $controller->getDisponibilidad();
} elseif ($uri === '/reservas' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\ReservaController();
    $controller->index();
} elseif ($uri === '/reservas' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\ReservaController();
    $controller->store();
} elseif ($uri === '/reservas/update' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\ReservaController();
    $controller->update();
} elseif ($uri === '/reservas/calendario' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\ReservaController();
    $controller->getCalendario();
} elseif ($uri === '/reservas/detalle' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\ReservaController();
    $controller->getDetalle();
} elseif ($uri === '/reservas/delete' && ($_SERVER['REQUEST_METHOD'] === 'DELETE' || $_SERVER['REQUEST_METHOD'] === 'POST')) {
    $controller = new \App\Controllers\ReservaController();
    $controller->delete();
} elseif ($uri === '/caja/movimientos' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\CajaController();
    $controller->getMovimientos();
} elseif ($uri === '/caja/sesion-actual' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\SesionCajaController();
    $controller->getSesionActual();
} elseif ($uri === '/caja/abrir' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\SesionCajaController();
    $controller->abrir();
} elseif ($uri === '/caja/cerrar' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\SesionCajaController();
    $controller->cerrar();
} elseif ($uri === '/caja/sesiones' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\SesionCajaController();
    $controller->getHistorial();
} elseif ($uri === '/caja/sesion-detalle' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\SesionCajaController();
    $controller->getDetalleSesion();
} elseif ($uri === '/caja/movimiento' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\CajaController();
    $controller->registrarMovimiento();
} elseif ($uri === '/checkout' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\BoletasController();
    $controller->processCheckout();
} elseif ($uri === '/boletas/detalle' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\BoletasController();
    $controller->getBoletaDetail();
} elseif ($uri === '/admin/config' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\ConfigController();
    $controller->index();
} elseif ($uri === '/admin/config' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\ConfigController();
    $controller->update();
} elseif ($uri === '/admin/users' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\UserController();
    $controller->index();
} elseif ($uri === '/admin/users' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\UserController();
    $controller->store();
} elseif ($uri === '/admin/users/update' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\UserController();
    $controller->update();
} elseif ($uri === '/admin/users/toggle' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\UserController();
    $controller->toggleActivo();
} elseif ($uri === '/admin/roles' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\RoleController();
    $controller->index();
} elseif ($uri === '/perdidas' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\PerdidaController();
    $controller->index();
} elseif ($uri === '/perdidas' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\PerdidaController();
    $controller->store();
} elseif ($uri === '/setup/fix-schema' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\SetupController();
    $controller->fixSchema();
} elseif ($uri === '/consumos/devolver' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\ConsumosController();
    $controller->devolver();
} elseif ($uri === '/consumos/delete' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\ConsumosController();
    $controller->destroy();
} elseif (preg_match('#^/consumos/(\d+)$#', $uri, $matches) && $_SERVER['REQUEST_METHOD'] === 'DELETE') {
    $_GET['id'] = $matches[1]; // Inject ID so controller can find it
    $controller = new \App\Controllers\ConsumosController();
    $controller->destroy();
} elseif ($uri === '/consumos/iniciar-servicio' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\ConsumosController();
    $controller->iniciarServicio();
} elseif ($uri === '/ingresos/devolver-llaves' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\IngresosController();
    $controller->devolverLlaves();
} elseif ($uri === '/ingresos/anular' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\IngresosController();
    $controller->anular();
} elseif ($uri === '/asistencia/marcar' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\AsistenciaController();
    $controller->marcar();
} elseif ($uri === '/asistencia/dashboard' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\AsistenciaController();
    $controller->dashboard();
} elseif ($uri === '/asistencia/toggledisponibilidad' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\AsistenciaController();
    $controller->toggleDisponibilidad();
} elseif ($uri === '/boletas/anular' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\BoletasController();
    $controller->anular();
} elseif ($uri === '/boletas/cambiar-metodo' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\BoletasController();
    $controller->cambiarMetodo();
} elseif ($uri === '/boletas/cambiar-monto' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\BoletasController();
    $controller->cambiarMonto();
} elseif ($uri === '/boletas/items' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\BoletasController();
    $controller->getAjusteItems();
} elseif ($uri === '/boletas/items/update' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\BoletasController();
    $controller->updateAjusteItems();
} elseif ($uri === '/solicitudes' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\SolicitudAjusteController();
    $controller->index();
} elseif ($uri === '/solicitudes/crear' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\SolicitudAjusteController();
    $controller->store();
} elseif ($uri === '/solicitudes/aprobar' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\SolicitudAjusteController();
    $controller->approve();
} elseif ($uri === '/solicitudes/rechazar' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\SolicitudAjusteController();
    $controller->reject();
} elseif ($uri === '/solicitudes/mis-resueltas' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\SolicitudAjusteController();
    $controller->getMisResueltas();
} elseif ($uri === '/solicitudes/marcar-vista' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\SolicitudAjusteController();
    $controller->marcarVista();
} elseif ($uri === '/solicitudes-ajuste' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\SolicitudAjusteController();
    $controller->store();
} elseif ($uri === '/solicitudes-ajuste' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\SolicitudAjusteController();
    $controller->index();
} elseif ($uri === '/solicitudes-ajuste/mis-resueltas' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $controller = new \App\Controllers\SolicitudAjusteController();
    $controller->getMisResueltas();
} elseif ($uri === '/solicitudes-ajuste/marcar-vista' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $controller = new \App\Controllers\SolicitudAjusteController();
    $controller->marcarVista();
} elseif (preg_match('#^/solicitudes-ajuste/(\\d+)/aprobar$#', $uri, $matches) && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true) ?: [];
    $input['id'] = $matches[1];
    file_put_contents('php://input', json_encode($input)); // This won't work, so we hack it
    $_POST['id'] = $matches[1]; // Another approach
    $controller = new \App\Controllers\SolicitudAjusteController();
    $controller->approve();
} elseif (preg_match('#^/solicitudes-ajuste/(\\d+)/rechazar$#', $uri, $matches) && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $_POST['id'] = $matches[1];
    $controller = new \App\Controllers\SolicitudAjusteController();
    $controller->reject();
} else {
    Response::error('Recurso no encontrado', 404);
}
