<?php
header('Content-Type: application/json; charset=utf-8');

$idUsuario = filter_input(INPUT_POST, 'id_usuario', FILTER_VALIDATE_INT);
$claveProblema = trim((string) ($_POST['problema'] ?? ''));
$observaciones = trim((string) ($_POST['observaciones'] ?? ''));

if (!$idUsuario || $idUsuario < 1 || $claveProblema === '' || strlen($observaciones) > 8000) {
    http_response_code(400);
    echo json_encode(["bandera" => false, "mensaje" => "Selecciona un problema y revisa las observaciones."], JSON_UNESCAPED_UNICODE);
    exit;
}

require_once __DIR__ . '/db_conexion.php';
require_once __DIR__ . '/inserts.php';
require_once __DIR__ . '/catalogo_problemas_lib.php';

try {
    $conexion = new db_conexion();
    $autorizacion = $conexion->conexion->prepare(
        "SELECT u.id_usuario
         FROM usuarios u
         INNER JOIN roles r ON u.id_rol = r.id_rol
         WHERE u.id_usuario = ? AND LOWER(r.nombre_rol) LIKE '%personal%'
         LIMIT 1"
    );
    $autorizacion->bind_param("i", $idUsuario);
    $autorizacion->execute();
    if ($autorizacion->get_result()->num_rows !== 1) {
        http_response_code(403);
        echo json_encode(["bandera" => false, "mensaje" => "Solo el personal puede crear tickets."], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $problemas = catalogo_problemas_lib::obtener($conexion->conexion);
    $seleccionado = null;
    foreach ($problemas as $problema) {
        if ($problema['clave'] === $claveProblema) {
            $seleccionado = $problema;
            break;
        }
    }
    if ($seleccionado === null) {
        http_response_code(400);
        echo json_encode(["bandera" => false, "mensaje" => "El problema seleccionado no es válido."], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $registrar = new inserts($conexion->conexion);
    $resultado = $registrar->insertarTickets(
        $idUsuario,
        $seleccionado['titulo'],
        $observaciones,
        $seleccionado['id_categoria'],
        $seleccionado['id_prioridad']
    );

    if (!$resultado) {
        throw new RuntimeException("No se pudo guardar el ticket.");
    }

    echo json_encode(["bandera" => true, "mensaje" => "Ticket registrado. El coordinador lo asignará a un agente."], JSON_UNESCAPED_UNICODE);
} catch (Throwable $error) {
    error_log('Error al crear ticket: ' . $error->getMessage());
    http_response_code(500);
    echo json_encode(["bandera" => false, "mensaje" => "No se pudo crear el ticket. Intenta de nuevo."], JSON_UNESCAPED_UNICODE);
}
