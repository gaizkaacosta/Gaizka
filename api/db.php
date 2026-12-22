<?php
/* Conexión a MySQL. Cada endpoint empieza con: require __DIR__ . '/db.php';
   y después usa $cn (la conexión) y $config (los ajustes). */
declare(strict_types=1);

require_once __DIR__ . '/_comun.php';

if (!is_file(__DIR__ . '/config.php')) {
    error_log('Falta api/config.php');
    error_respuesta('La web no está configurada.', 500);
}
$config = require __DIR__ . '/config.php';
date_default_timezone_set($config['zona_horaria']);

// Que MySQLi lance excepciones cuando algo falle
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

try {
    $bd = $config['bd'];
    $cn = new mysqli($bd['host'], $bd['usuario'], $bd['clave'], $bd['nombre'], $bd['puerto']);
    $cn->set_charset('utf8mb4');
    $cn->query("SET time_zone = '" . date('P') . "'"); // la misma hora en PHP y en MySQL
} catch (mysqli_sql_exception $e) {
    error_log('BD: ' . $e->getMessage()); // el detalle va al registro, nunca al navegador
    error_respuesta('No se puede conectar con la base de datos.', 500);
}
