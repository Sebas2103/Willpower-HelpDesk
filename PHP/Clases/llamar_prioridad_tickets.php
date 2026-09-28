<?php
header('Content-Type: application/json'); // Establecer el encabezado de respuesta como JSON
require_once(__DIR__ . '/db_conexion.php'); // Incluir el archivo de conexión a la base de datos
require_once(__DIR__ . '/consultas.php'); // Incluir el archivo de consultas
$cConexion = new db_conexion(); // Crear una instancia de la clase de conexión a la base de datos
$cConsulta = new consultas($cConexion->conexion); // Crear una instancia de la clase de consultas y pasar la conexión a la base de datos


$prioridades = $cConsulta->obtenerPrioridades_tickets(); // Llamar al método obtenerPrioridades para obtener las prioridades de la base de datos



echo json_encode($prioridades); // Convertir el array de prioridades a JSON y enviarlo como respuesta
