<?php
header('Content-Type: application/json; charset=utf-8');

$idUsuario = filter_input(INPUT_GET, 'id_usuario', FILTER_VALIDATE_INT);
if (!$idUsuario || $idUsuario < 1) {
    http_response_code(400);
    echo json_encode(["mensaje" => "Falta un id_usuario válido"], JSON_UNESCAPED_UNICODE);
    exit;
}

require_once __DIR__ . '/db_conexion.php';
require_once __DIR__ . '/consultas.php';

$cConexion = new db_conexion();
$cConsulta = new consultas($cConexion->conexion);

echo json_encode($cConsulta->obtenerTicketsDeSolicitante($idUsuario), JSON_UNESCAPED_UNICODE);
