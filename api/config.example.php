<?php
/* Plantilla: copia este archivo como config.php y pon tus datos.
   config.php NO se sube a GitHub (tiene la contraseña). */
return [
    'bd' => [
        'host'    => '127.0.0.1',
        'puerto'  => 3306,
        'nombre'  => 'gaizka_web',
        'usuario' => 'gaizka_web_app',
        'clave'   => 'CAMBIA_ESTA_CLAVE',
    ],
    'zona_horaria' => 'Europe/Madrid',

    // Freno al spam: mensajes por hora desde la misma conexión
    'mensajes_por_hora' => 5,
];
