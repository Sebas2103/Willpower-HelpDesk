<?php
header('Content-Type: application/json');

require_once __DIR__ . '/db_conexion.php';
require_once __DIR__ . '/consultas.php';

$cConecxion = new db_conexion();
$cConsulta = new consultas($cConecxion->conexion);

echo json_encode($cConsulta->obtenerTickets());
?>