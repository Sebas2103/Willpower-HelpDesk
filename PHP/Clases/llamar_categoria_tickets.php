<?php
header('Content-Type: application/json'); // Establecer el encabezado de respuesta como JSON
require_once(__DIR__ . '/db_conexion.php'); // Incluir el archivo de conexión a la base de datos
require_once(__DIR__ . '/consultas.php');

    $cConexion = new db_conexion(); // Crear una instancia de la clase de conexión a la base de datos
    $cConsulta= new consultas($cConexion->conexion); // Crear una instancia de la clase de consultas y pasar la conexión a la base de datos
    $categorias = $cConsulta->obtenerCategorias();
    
    echo json_encode($categorias);
?>