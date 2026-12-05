<?php
header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/db_conexion.php';
require_once __DIR__ . '/consultas.php';

$cConexion = new db_conexion();
$cConsulta = new consultas($cConexion->conexion);

echo json_encode($cConsulta->obtenerPrioridades_tickets(), JSON_UNESCAPED_UNICODE);
