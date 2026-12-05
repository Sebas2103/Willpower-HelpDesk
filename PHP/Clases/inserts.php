
<?php
class inserts
{
    private mysqli $conexion;


    public function __construct(mysqli $conexion)
    {
        $this->conexion = $conexion;
    }

    public function insertarTickets(int $id_usuario, string $titulo, string $descripcion, int $categoria, int $prioridad): bool
    {

        $sql = "INSERT INTO `tickets`( `titulo`, `descripcion`, `id_categoria`, `id_prioridad`, `id_estado`, `id_solicitante`, `id_agente`) VALUES (?,?,?,?,?,?,?)";
        $id_estado = 2;
        $id_agente = null;
        $preparacion = $this->conexion->prepare($sql);

        $preparacion->bind_param("ssiiiii", $titulo, $descripcion, $categoria, $prioridad, $id_estado, $id_usuario, $id_agente);
        $resultado = $preparacion->execute();
        return $resultado;
    }
}
?>
