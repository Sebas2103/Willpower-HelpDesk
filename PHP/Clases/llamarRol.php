<?php
header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/db_conexion.php';
require_once __DIR__ . '/consultas.php';

$cConexion = new db_conexion();
$cConsulta = new consultas($cConexion->conexion);
$roles = $cConsulta->obtenerRoles();

echo json_encode($roles, JSON_UNESCAPED_UNICODE);

 