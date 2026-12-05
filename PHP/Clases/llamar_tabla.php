<?php
header('Content-Type: application/json'); // Establecer el encabezado de respuesta como JSON

$idUsuario = filter_input(INPUT_GET, 'id_usuario', FILTER_VALIDATE_INT);
if (!$idUsuario || $idUsuario < 1) {
	http_response_code(400);
	echo json_encode(["mensaje" => "Falta un id_usuario válido"]);
	exit;
}

require_once(__DIR__ . '/db_conexion.php'); // Incluir el archivo de conexión a la base de datos
require_once(__DIR__ . '/consultas.php');

$cConexion = new db_conexion();
$cConsulta = new consultas($cConexion->conexion);

$resultado = $cConsulta->obtenerTicketsDeSolicitante($idUsuario);

echo json_encode($resultado, JSON_UNESCAPED_UNICODE);



