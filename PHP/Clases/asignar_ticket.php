<?php
header('Content-Type: application/json; charset=utf-8');

$idCoordinador = filter_input(INPUT_POST, 'id_usuario', FILTER_VALIDATE_INT);
$idTicket = filter_input(INPUT_POST, 'id_ticket', FILTER_VALIDATE_INT);
$idAgente = filter_input(INPUT_POST, 'id_agente', FILTER_VALIDATE_INT);
$comentario = trim((string) ($_POST['comentario'] ?? ''));

if (!$idCoordinador || !$idTicket || !$idAgente || $idCoordinador < 1 || $idTicket < 1 || $idAgente < 1) {
    http_response_code(400);
    echo json_encode(["mensaje" => "Faltan datos válidos para asignar el ticket"], JSON_UNESCAPED_UNICODE);
    exit;
}

if (strlen($comentario) > 2000) {
    http_response_code(400);
    echo json_encode(["mensaje" => "El comentario es demasiado largo"], JSON_UNESCAPED_UNICODE);
    exit;
}

require_once __DIR__ . '/db_conexion.php';

$conexion = null;
$transaccionIniciada = false;

try {
    $db = new db_conexion();
    $conexion = $db->conexion;
    $conexion->begin_transaction();
    $transaccionIniciada = true;

    $autorizacion = $conexion->prepare(
        "SELECT u.id_usuario
         FROM usuarios u
         INNER JOIN roles r ON u.id_rol = r.id_rol
                 WHERE u.id_usuario = ?
                     AND (LOWER(r.nombre_rol) LIKE '%coordinador%' OR LOWER(r.nombre_rol) LIKE '%gerencia%')
         LIMIT 1
         FOR UPDATE"
    );
    $autorizacion->bind_param("i", $idCoordinador);
    $autorizacion->execute();
    if ($autorizacion->get_result()->num_rows !== 1) {
        $conexion->rollback();
        http_response_code(403);
        echo json_encode(["mensaje" => "Se requiere un usuario coordinador"], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $consultaAgente = $conexion->prepare(
        "SELECT u.nombre
         FROM usuarios u
         INNER JOIN roles r ON u.id_rol = r.id_rol
         WHERE u.id_usuario = ? AND LOWER(r.nombre_rol) LIKE '%agente%' AND u.activo = 1
         LIMIT 1
         FOR UPDATE"
    );
    $consultaAgente->bind_param("i", $idAgente);
    $consultaAgente->execute();
    $agente = $consultaAgente->get_result()->fetch_assoc();
    if (!$agente) {
        $conexion->rollback();
        http_response_code(400);
        echo json_encode(["mensaje" => "El agente ya no está activo o no existe"], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $actualizar = $conexion->prepare(
        "UPDATE tickets
         SET id_agente = ?, id_estado = 3
         WHERE id_ticket = ? AND id_estado NOT IN (5, 6) AND (id_agente IS NULL OR id_agente = 0)"
    );
    $actualizar->bind_param("ii", $idAgente, $idTicket);
    $actualizar->execute();
    if ($actualizar->affected_rows !== 1) {
        $conexion->rollback();
        http_response_code(409);
        echo json_encode(["mensaje" => "El ticket ya no está abierto y sin asignar. Actualiza la lista."], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $comentarioHistorial = 'Asignado a ' . $agente['nombre'];
    if ($comentario !== '') {
        $comentarioHistorial .= ' | ' . $comentario;
    }

    $historial = $conexion->prepare(
        "INSERT INTO historial_estados (id_ticket, id_estado_nuevo, id_usuario, comentario)
         VALUES (?, 3, ?, ?)"
    );
    $historial->bind_param("iis", $idTicket, $idCoordinador, $comentarioHistorial);
    $historial->execute();

    $conexion->commit();
    echo json_encode([
        "exito" => true,
        "mensaje" => "Ticket asignado a " . $agente['nombre'],
    ], JSON_UNESCAPED_UNICODE);
} catch (Throwable $error) {
    if ($conexion && $transaccionIniciada) {
        $conexion->rollback();
    }
    error_log('Error al asignar ticket: ' . $error->getMessage());
    http_response_code(500);
    echo json_encode(["mensaje" => "No se pudo asignar el ticket. No se guardaron cambios."], JSON_UNESCAPED_UNICODE);
}