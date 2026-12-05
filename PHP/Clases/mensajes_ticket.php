<?php
header('Content-Type: application/json; charset=utf-8');

$idUsuario = filter_input(INPUT_POST, 'id_usuario', FILTER_VALIDATE_INT);
$idTicket = filter_input(INPUT_POST, 'id_ticket', FILTER_VALIDATE_INT);
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $idUsuario = filter_input(INPUT_GET, 'id_usuario', FILTER_VALIDATE_INT);
    $idTicket = filter_input(INPUT_GET, 'id_ticket', FILTER_VALIDATE_INT);
}

if (!$idUsuario || !$idTicket || $idUsuario < 1 || $idTicket < 1) {
    http_response_code(400);
    echo json_encode(["mensaje" => "Falta un usuario o ticket válido."], JSON_UNESCAPED_UNICODE);
    exit;
}

require_once __DIR__ . '/db_conexion.php';

try {
    $db = new db_conexion();
    $conexion = $db->conexion;
    $autorizacion = $conexion->prepare(
        "SELECT t.id_ticket
         FROM tickets t
         INNER JOIN usuarios u ON u.id_usuario = ?
         INNER JOIN roles r ON r.id_rol = u.id_rol
         WHERE t.id_ticket = ?
           AND (
             (LOWER(r.nombre_rol) LIKE '%personal%' AND t.id_solicitante = u.id_usuario)
             OR (LOWER(r.nombre_rol) LIKE '%agente%' AND t.id_agente = u.id_usuario)
           )
         LIMIT 1"
    );
    $autorizacion->bind_param("ii", $idUsuario, $idTicket);
    $autorizacion->execute();
    if ($autorizacion->get_result()->num_rows !== 1) {
        http_response_code(403);
        echo json_encode(["mensaje" => "Solo el personal solicitante y el agente asignado pueden usar este chat."], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $mensaje = trim((string) ($_POST['mensaje'] ?? ''));
        if ($mensaje === '' || strlen($mensaje) > 8000) {
            http_response_code(400);
            echo json_encode(["mensaje" => "Escribe un mensaje de hasta 2000 caracteres."], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $insertar = $conexion->prepare(
            "INSERT INTO ticket_mensajes (id_ticket, id_usuario, mensaje) VALUES (?, ?, ?)"
        );
        $insertar->bind_param("iis", $idTicket, $idUsuario, $mensaje);
        $insertar->execute();
        echo json_encode(["exito" => true], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        http_response_code(405);
        echo json_encode(["mensaje" => "Método no permitido."], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $consulta = $conexion->prepare(
        "SELECT m.id_mensaje, m.id_usuario, m.mensaje, m.fecha_creacion, u.nombre AS nombre_usuario, r.nombre_rol
         FROM ticket_mensajes m
         INNER JOIN usuarios u ON u.id_usuario = m.id_usuario
         INNER JOIN roles r ON r.id_rol = u.id_rol
         WHERE m.id_ticket = ?
         ORDER BY m.id_mensaje ASC"
    );
    $consulta->bind_param("i", $idTicket);
    $consulta->execute();
    $resultado = $consulta->get_result();
    $mensajes = [];
    while ($fila = $resultado->fetch_assoc()) {
        $mensajes[] = $fila;
    }

    echo json_encode($mensajes, JSON_UNESCAPED_UNICODE);
} catch (Throwable $error) {
    error_log('Error al consultar el chat del ticket: ' . $error->getMessage());
    http_response_code(500);
    echo json_encode(["mensaje" => "No se pudo cargar el chat. Verifica que la migración ticket_mensajes.sql esté aplicada."], JSON_UNESCAPED_UNICODE);
}
