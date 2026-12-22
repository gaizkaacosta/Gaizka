<?php
/* =========================================================
   Funciones comunes de la API (las carga db.php)
   Respuestas, siempre con el mismo formato:
     bien → {"ok": true,  "datos": ...}
     mal  → {"ok": false, "error": {"mensaje": "...", "campos": {...}}}
   ========================================================= */
declare(strict_types=1);

function json_respuesta(array $cuerpo, int $estado = 200): never
{
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    http_response_code($estado);
    echo json_encode($cuerpo, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    exit;
}

function ok_respuesta(mixed $datos, int $estado = 200): never
{
    json_respuesta(['ok' => true, 'datos' => $datos], $estado);
}

function error_respuesta(string $mensaje, int $estado = 400, array $campos = []): never
{
    $error = ['mensaje' => $mensaje];
    if ($campos) {
        $error['campos'] = $campos;
    }
    json_respuesta(['ok' => false, 'error' => $error], $estado);
}

/** Corta con 405 si la petición no llega con el método esperado */
function exigir_metodo(string $metodo): void
{
    if ($_SERVER['REQUEST_METHOD'] !== $metodo) {
        header('Allow: ' . $metodo);
        error_respuesta('Método no permitido.', 405);
    }
}

/** Lee el JSON de la petición. Exigir application/json evita envíos desde formularios de otras webs */
function leer_json(): array
{
    if (!str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')) {
        error_respuesta('Los datos deben enviarse en formato JSON.', 415);
    }
    $datos = json_decode(file_get_contents('php://input'), true);
    if (!is_array($datos)) {
        error_respuesta('El JSON enviado no es válido.', 400);
    }
    return $datos;
}

/** Texto de un campo sin espacios de sobra. Si no es un texto, devuelve '' */
function texto(array $datos, string $campo): string
{
    $valor = $datos[$campo] ?? '';
    return is_string($valor) ? trim($valor) : '';
}

/** Deja solo los números de un teléfono y quita el prefijo de España */
function solo_digitos(string $telefono): string
{
    $numeros = preg_replace('/\D/', '', $telefono);
    return preg_replace('/^(0034|34)(?=\d{9}$)/', '', $numeros);
}

/** Identifica la conexión sin guardar la IP: se guarda cifrada con la clave de config.php */
function origen_peticion(array $config): string
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    $binaria = inet_pton($ip);
    if ($binaria !== false && strlen($binaria) === 16) {
        // En IPv6 una casa tiene muchísimas direcciones: cuenta solo el principio
        $ip = bin2hex(substr($binaria, 0, 8));
    }
    return hash_hmac('sha256', $ip, $config['bd']['clave']);
}

/** Apunta el intento y dice si todavía está permitido */
function intento_permitido(mysqli $cn, array $config): bool
{
    $cn->query('DELETE FROM intentos WHERE creado < NOW() - INTERVAL 1 DAY');

    $origen = origen_peticion($config);
    $stmt = $cn->prepare('SELECT COUNT(*) AS total FROM intentos WHERE origen = ? AND creado > NOW() - INTERVAL 1 HOUR');
    $stmt->bind_param('s', $origen);
    $stmt->execute();
    if ((int) $stmt->get_result()->fetch_assoc()['total'] >= $config['mensajes_por_hora']) {
        return false;
    }

    $stmt = $cn->prepare('INSERT INTO intentos (origen) VALUES (?)');
    $stmt->bind_param('s', $origen);
    $stmt->execute();
    return true;
}
