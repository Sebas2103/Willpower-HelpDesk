<?php
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/db_conexion.php';
require_once __DIR__ . '/catalogo_problemas_lib.php';

try {
    $conexion = new db_conexion();
    echo json_encode(catalogo_problemas_lib::obtener($conexion->conexion), JSON_UNESCAPED_UNICODE);
} catch (Throwable $error) {
    error_log('Error al cargar catálogo de problemas: ' . $error->getMessage());
    http_response_code(500);
    echo json_encode(["mensaje" => "No se pudo cargar el catálogo de problemas"], JSON_UNESCAPED_UNICODE);
}
