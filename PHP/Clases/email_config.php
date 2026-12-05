<?php

function obtenerConfiguracionCorreo(): array
{
    $rutasLocales = [
        __DIR__ . '/email_config.local.php',
        dirname(__DIR__) . '/email_config.local.php',
    ];
    foreach ($rutasLocales as $rutaLocal) {
        if (!is_file($rutaLocal)) {
            continue;
        }

            $config = require $rutaLocal;
        return [
            'host'         => trim((string) ($config['host'] ?? 'smtp.office365.com')),
            'puerto'       => (int) ($config['puerto'] ?? 587),
            'usuario'      => trim((string) ($config['usuario'] ?? '')),
            'clave'        => (string) ($config['clave'] ?? ''),
            'desde'        => trim((string) ($config['desde'] ?? ($config['usuario'] ?? ''))),
            'nombre_desde' => trim((string) ($config['nombre_desde'] ?? 'Mesa de Ayuda')),
        ];
    }

    $usuario = trim((string) getenv('SMTP_USER'));
    $clave = (string) getenv('SMTP_PASS');

    return [
        'host' => trim((string) (getenv('SMTP_HOST') ?: 'sandbox.smtp.mailtrap.io')),
        'puerto' => (int) (getenv('SMTP_PORT') ?: 587),
        'usuario' => $usuario,
        'clave' => $clave,
        'desde' => trim((string) (getenv('SMTP_FROM') ?: $usuario)),
        'nombre_desde' => trim((string) (getenv('SMTP_FROM_NAME') ?: 'Mesa de Ayuda')),
    ];
}