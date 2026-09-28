<?php
header('Content-Type: application/json'); // Establecer el encabezado de respuesta como JSON
require_once(__DIR__ . '/db_conexion.php'); // Incluir el archivo de conexión a la base de datos
require_once(__DIR__ . '/inserts.php');
$cConexion = new db_conexion(); // Crear una instancia de la clase de conexión a la base de datos
$titulo = $_POST["titulo"];
$descripcion = $_POST["descripcion"];
$categoria = $_POST["categoria"];
$prioridad = $_POST["prioridad"];
$id_usuario = $_POST["id_usuario"];





$registrar = new  inserts($cConexion->conexion);
$resultado = $registrar->insertarTickets($id_usuario, $titulo, $descripcion, $categoria, $prioridad);

if ($resultado) {

    echo json_encode(["bandera" => true, "mensaje" => "Se registro correctamente tu ticket"]);
    exit;
}
echo json_encode(["bandera" => false, "mensaje" => "Se presento un error al registrar el ticket"]);
