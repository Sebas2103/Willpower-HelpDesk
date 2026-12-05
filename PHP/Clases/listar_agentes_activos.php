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
        SELECT u.id_usuario, u.nombre, COUNT(t.id_ticket) AS en_curso
        FROM usuarios u
        INNER JOIN roles r ON u.id_rol = r.id_rol
        LEFT JOIN tickets t ON t.id_agente = u.id_usuario AND t.id_estado IN (3, 4)
        WHERE LOWER(r.nombre_rol) LIKE '%agente%' AND u.activo = 1
        GROUP BY u.id_usuario, u.nombre
        ORDER BY en_curso ASC, u.nombre
    ";
    $resultado = $conexion->conexion->query($sql);
    $agentes = [];
    while ($fila = $resultado->fetch_assoc()) {
        $fila['en_curso'] = (int) $fila['en_curso'];
        $agentes[] = $fila;
    }

    echo json_encode($agentes, JSON_UNESCAPED_UNICODE);
} catch (Throwable $error) {
    error_log('Error al listar agentes activos: ' . $error->getMessage());
    http_response_code(500);
    echo json_encode(["mensaje" => "No se pudieron consultar los agentes"], JSON_UNESCAPED_UNICODE);
}