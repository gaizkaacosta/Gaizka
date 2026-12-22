<?php
/* =========================================================
   POST api/mensajes.php
   Guarda un mensaje del formulario de contacto.

   Recibe:  {"nombre": "Ana", "telefono": "600112233", "mensaje": "", "acepto": true, "sitio": ""}
   Responde:
     201 → {"ok": true, "datos": {"guardado": true}}
     422 → algún campo está mal     429 → demasiados mensajes seguidos
   ========================================================= */
declare(strict_types=1);

require __DIR__ . '/db.php';

exigir_metodo('POST');
$datos = leer_json();

// Campo trampa: no se ve en la página. Si viene relleno es un robot:
// se le dice que todo ha ido bien y no se guarda nada.
if (texto($datos, 'sitio') !== '') {
    ok_respuesta(['guardado' => true], 201);
}

// ---------- 1. Leer y validar ----------
$nombre   = texto($datos, 'nombre');
$telefono = solo_digitos(texto($datos, 'telefono'));
$mensaje  = texto($datos, 'mensaje');
$campos   = [];

if (mb_strlen($nombre) < 2 || mb_strlen($nombre) > 100) {
    $campos['nombre'] = 'Escribe tu nombre.';
}
if (!preg_match('/^[6789]\d{8}$/', $telefono)) {
    $campos['telefono'] = 'Escribe un teléfono de 9 cifras.';
}
if (mb_strlen($mensaje) > 2000) {
    $campos['mensaje'] = 'El mensaje es demasiado largo.';
}
if (($datos['acepto'] ?? false) !== true) {
    $campos['acepto'] = 'Tienes que aceptar la política de privacidad.';
}
if ($campos) {
    error_respuesta('Revisa los campos marcados.', 422, $campos);
}

// ---------- 2. Guardar ----------
try {
    if (!intento_permitido($cn, $config)) {
        error_respuesta('Has enviado varios mensajes seguidos. Llámame al 644 40 84 08.', 429);
    }
    $stmt = $cn->prepare('INSERT INTO mensajes (nombre, telefono, mensaje) VALUES (?, ?, ?)');
    $stmt->bind_param('sss', $nombre, $telefono, $mensaje);
    $stmt->execute();
} catch (mysqli_sql_exception $e) {
    error_log('mensajes: ' . $e->getMessage());
    error_respuesta('No se ha podido guardar tu mensaje.', 500);
}

ok_respuesta(['guardado' => true], 201);
