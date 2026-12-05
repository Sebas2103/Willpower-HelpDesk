<?php
header('Content-Type: application/json; charset=utf-8');

$idUsuario = filter_input(INPUT_GET, 'id_usuario', FILTER_VALIDATE_INT);
if (!$idUsuario || $idUsuario < 1) {
    http_response_code(400);
    echo json_encode(["mensaje" => "Falta un id_usuario válido"], JSON_UNESCAPED_UNICODE);
    exit;
}

require_once __DIR__ . '/db_conexion.php';

try {
    $conexion = new db_conexion();
    $autorizacion = $conexion->conexion->prepare(
        "SELECT u.id_usuario
         FROM usuarios u
         INNER JOIN roles r ON u.id_rol = r.id_rol
                 WHERE u.id_usuario = ?
                     AND (LOWER(r.nombre_rol) LIKE '%coordinador%' OR LOWER(r.nombre_rol) LIKE '%gerencia%')
         LIMIT 1"
    );
    $autorizacion->bind_param("i", $idUsuario);
    $autorizacion->execute();
    if ($autorizacion->get_result()->num_rows !== 1) {
        http_response_code(403);
        echo json_encode(["mensaje" => "Se requiere un usuario coordinador"], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $sql = "
        SELECT
            t.id_ticket,
            t.titulo,
            t.descripcion AS ticket_descripcion,
            t.id_estado,
            t.id_categoria,
            t.id_prioridad,
            t.id_agente,
            COALESCE(c.nombre, 'Sin categoría') AS nombre_categoria,
            COALESCE(p.nombre, 'Sin prioridad') AS nombre_prioridad,
            COALESCE(e.nombre, 'Sin estado') AS nombre_estado,
            u_sol.nombre AS solicitante_nombre,
            u_age.nombre AS agente_nombre,
            t.fecha_creacion,
            t.fecha_actualizacion
        FROM tickets t
        LEFT JOIN categorias c ON t.id_categoria = c.id_categoria
        LEFT JOIN prioridades p ON t.id_prioridad = p.id_prioridad
        LEFT JOIN estados e ON t.id_estado = e.id_estado
        LEFT JOIN usuarios u_sol ON t.id_solicitante = u_sol.id_usuario
        LEFT JOIN usuarios u_age ON t.id_agente = u_age.id_usuario
        ORDER BY t.fecha_creacion DESC, t.id_ticket DESC
    ";
    $resultado = $conexion->conexion->query($sql);
    $tickets = [];
    while ($fila = $resultado->fetch_assoc()) {
        $tickets[] = $fila;
    }

    echo json_encode($tickets, JSON_UNESCAPED_UNICODE);
} catch (Throwable $error) {
    error_log('Error al consultar tickets del coordinador: ' . $error->getMessage());
    http_response_code(500);
    echo json_encode(["mensaje" => "No se pudieron consultar los tickets"], JSON_UNESCAPED_UNICODE);
}