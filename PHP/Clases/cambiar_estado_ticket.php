<?php
header('Content-Type: application/json; charset=utf-8');

use PHPMailer\PHPMailer\PHPMailer;

$idUsuario = filter_input(INPUT_POST, 'id_usuario', FILTER_VALIDATE_INT);
$idTicket = filter_input(INPUT_POST, 'id_ticket', FILTER_VALIDATE_INT);
$accion = trim((string) ($_POST['accion'] ?? ''));

if (!$idUsuario || !$idTicket || $idUsuario < 1 || $idTicket < 1) {
    http_response_code(400);
    echo json_encode(['mensaje' => 'Faltan datos validos para cambiar el estado'], JSON_UNESCAPED_UNICODE);
    exit;
}

$estadosPermitidos = [
    'iniciar' => 4,
    'resolver' => 5,
];

if (!isset($estadosPermitidos[$accion])) {
    http_response_code(400);
    echo json_encode(['mensaje' => 'Accion no valida'], JSON_UNESCAPED_UNICODE);
    exit;
}

$comentario = trim((string) ($_POST['comentario'] ?? ''));
if (strlen($comentario) > 255) {
    http_response_code(400);
    echo json_encode(['mensaje' => 'El comentario no puede superar 255 caracteres'], JSON_UNESCAPED_UNICODE);
    exit;
}

require_once __DIR__ . '/db_conexion.php';
require_once __DIR__ . '/email_config.php';
require_once dirname(__DIR__, 2) . '/vendor/autoload.php';

$conexion = null;
$transaccionIniciada = false;

try {
    $db = new db_conexion();
    $conexion = $db->conexion;
    $conexion->begin_transaction();
    $transaccionIniciada = true;

    $consulta = $conexion->prepare(
        "SELECT t.titulo, t.id_estado,
                sol.nombre AS solicitante_nombre,
                sol.correo AS solicitante_correo
         FROM tickets t
         INNER JOIN usuarios sol ON sol.id_usuario = t.id_solicitante
         INNER JOIN usuarios ag ON ag.id_usuario = t.id_agente
         WHERE t.id_ticket = ? AND t.id_agente = ?
         LIMIT 1
         FOR UPDATE"
    );
    $consulta->bind_param("ii", $idTicket, $idUsuario);
    $consulta->execute();
    $ticket = $consulta->get_result()->fetch_assoc();

    if (!$ticket) {
        $conexion->rollback();
        http_response_code(403);
        echo json_encode(['mensaje' => 'El ticket no existe o no esta asignado a este agente'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if (in_array((int) $ticket['id_estado'], [5, 6], true)) {
        $conexion->rollback();
        http_response_code(409);
        echo json_encode(['mensaje' => 'El ticket ya se encuentra finalizado'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $nuevoEstado = $estadosPermitidos[$accion];
    $actualizar = $conexion->prepare(
        "UPDATE tickets SET id_estado = ? WHERE id_ticket = ?"
    );
    $actualizar->bind_param("ii", $nuevoEstado, $idTicket);
    $actualizar->execute();

    $historial = $conexion->prepare(
        "INSERT INTO historial_estados (id_ticket, id_estado_nuevo, id_usuario, comentario)
         VALUES (?, ?, ?, ?)"
    );
    $historial->bind_param("iiis", $idTicket, $nuevoEstado, $idUsuario, $comentario);
    $historial->execute();

    $conexion->commit();
    $transaccionIniciada = false;

    $correoEnviado = false;
    $mensajeCorreo = '';

    if ($accion === 'resolver') {
        $correoSolicitante = trim((string) ($ticket['solicitante_correo'] ?? ''));

        if ($correoSolicitante === '') {
            $mensajeCorreo = 'El ticket se resolvio, pero el solicitante no tiene correo registrado.';
        } else {
            $smtp = obtenerConfiguracionCorreo();
            $variablesFaltantes = [];
            foreach (['usuario', 'clave', 'desde'] as $campo) {
                if ($smtp[$campo] === '') {
                    $variablesFaltantes[] = $campo;
                }
            }

            if ($variablesFaltantes) {
                error_log('Correo de ticket: faltan configuraciones SMTP: ' . implode(', ', $variablesFaltantes));
                $mensajeCorreo = 'El ticket se resolvio, pero faltan configurar los datos SMTP.';
            } else {
                $correo = new PHPMailer(true);

                try {
                    $nombreSeguro = htmlspecialchars((string) $ticket['solicitante_nombre'], ENT_QUOTES, 'UTF-8');
                    $tituloSeguro = htmlspecialchars((string) $ticket['titulo'], ENT_QUOTES, 'UTF-8');
                    $comentarioSeguro = htmlspecialchars($comentario, ENT_QUOTES, 'UTF-8');

                    if (getenv('SMTP_DEBUG') === '1') {
                        $correo->SMTPDebug = 2;
                        $correo->Debugoutput = static function ($mensaje, $nivel): void {
                            error_log("PHPMailer SMTP [{$nivel}]: {$mensaje}");
                        };
                    }

                    $correo->isSMTP();
                    $correo->Host = $smtp['host'];
                    $correo->Port = $smtp['puerto'];
                    $correo->SMTPAuth = true;
                    $correo->Username = $smtp['usuario'];
                    $correo->Password = $smtp['clave'];
                    $correo->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
                    $correo->CharSet = 'UTF-8';

                    $correo->setFrom($smtp['desde'], $smtp['nombre_desde']);
                    $correo->addAddress($correoSolicitante, (string) $ticket['solicitante_nombre']);
                    $correo->isHTML(true);
                    $correo->Subject = "Ticket #{$idTicket} finalizado";
                    $correo->Body =
                        "<h2>Tu ticket fue finalizado</h2>"
                        . "<p>Hola {$nombreSeguro},</p>"
                        . "<p>El ticket <strong>#{$idTicket}: {$tituloSeguro}</strong> ha sido marcado como resuelto.</p>"
                        . ($comentario !== '' ? "<p><strong>Comentario:</strong> {$comentarioSeguro}</p>" : '')
                        . "<p>Atentamente,<br>Mesa de Ayuda</p>";
                    $correo->AltBody =
                        "Hola {$ticket['solicitante_nombre']}, el ticket #{$idTicket}: {$ticket['titulo']} ha sido marcado como resuelto."
                        . ($comentario !== '' ? "\nComentario: {$comentario}" : '');

                    $correo->send();
                    $correoEnviado = true;
                    $mensajeCorreo = 'Notificacion aceptada por el servidor SMTP.';
                } catch (Throwable $error) {
                    error_log(
                        'Error enviando correo de ticket finalizado: '
                        . $error->getMessage()
                        . ' | PHPMailer: '
                        . $correo->ErrorInfo
                    );
                    $mensajeCorreo = 'El ticket se resolvio, pero no se pudo enviar el correo. Revisa el log de Apache.';
                }
            }
        }
    }

    $mensaje = $accion === 'resolver'
        ? 'Ticket marcado como resuelto.'
        : 'Ticket marcado como en proceso.';

    if ($mensajeCorreo !== '') {
        $mensaje .= ' ' . $mensajeCorreo;
    }

    echo json_encode([
        'exito' => true,
        'correo_enviado' => $correoEnviado,
        'mensaje' => $mensaje,
    ], JSON_UNESCAPED_UNICODE);
} catch (Throwable $error) {
    if ($conexion && $transaccionIniciada) {
        $conexion->rollback();
    }
    error_log('Error cambiando estado del ticket: ' . $error->getMessage());
    http_response_code(500);
    echo json_encode(['mensaje' => 'No se pudo cambiar el estado del ticket'], JSON_UNESCAPED_UNICODE);
}