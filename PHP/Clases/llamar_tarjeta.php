<?php
header('Content-Type: application/json; charset=utf-8');

$idUsuario = filter_input(INPUT_POST, 'id_usuario', FILTER_VALIDATE_INT);
if (!$idUsuario || $idUsuario < 1) {
    http_response_code(400);
    echo json_encode(["mensaje" => "Falta un id_usuario válido"], JSON_UNESCAPED_UNICODE);
    exit;
}

require_once __DIR__ . '/db_conexion.php';
require_once __DIR__ . '/consultas.php';

try {
    $conexion = new db_conexion();
    $consulta = new consultas($conexion->conexion);
    $tarjeta = $consulta->llamar_tarjetaAgente($idUsuario);

    echo json_encode($tarjeta, JSON_UNESCAPED_UNICODE);
} catch (Throwable $error) {
    error_log('Error al cargar resumen del agente: ' . $error->getMessage());
    http_response_code(500);
    echo json_encode(["mensaje" => "No se pudo cargar el resumen del agente."], JSON_UNESCAPED_UNICODE);
}
?>