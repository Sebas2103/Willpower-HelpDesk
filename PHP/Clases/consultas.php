<?php

class consultas
{
    private mysqli $conexion;

    public function __construct(mysqli $conexion)
    {
        $this->conexion = $conexion;
    }

    public function llamarUsuario($correo, $contrasena)
    {
        $sql = "SELECT * FROM usuarios WHERE correo = ?";
        $preparacion = mysqli_prepare($this->conexion, $sql);

        if (!$preparacion) {
            return false;
        }

        mysqli_stmt_bind_param($preparacion, "s", $correo);
        mysqli_stmt_execute($preparacion);
        $resultado = mysqli_stmt_get_result($preparacion);
        $usuario = mysqli_fetch_assoc($resultado);

        if (!$usuario) {
            return false;
        }

        if (isset($usuario['password_hash']) && password_verify($contrasena, $usuario['password_hash'])) {
            return $usuario;
        }

        return false;
    }

    public function obtenerRoles(): array
    {
        $resultado = mysqli_query($this->conexion, "SELECT * FROM roles");
        $roles = [];

        while ($fila = mysqli_fetch_assoc($resultado)) {
            $roles[] = $fila;
        }

        return $roles;
    }

    public function obtenerPrioridades_tickets(): array
    {
        $resultado = mysqli_query($this->conexion, "SELECT * FROM prioridades ORDER BY id_prioridad ASC");
        $prioridades = [];

        while ($fila = mysqli_fetch_assoc($resultado)) {
            $prioridades[] = $fila;
        }

        return $prioridades;
    }

    public function obtenerCategorias(): array
    {
        $resultado = mysqli_query($this->conexion, "SELECT * FROM categorias ORDER BY id_categoria ASC");
        $categorias = [];

        while ($fila = mysqli_fetch_assoc($resultado)) {
            $categorias[] = $fila;
        }

        return $categorias;
    }

    public function obtenerTickets(): array
    {
        $sql = "
            SELECT 
                t.id_ticket,
                t.titulo,
                t.descripcion AS ticket_descripcion,
                COALESCE(c.nombre, 'Sin categoría') AS nombre_categoria,
                COALESCE(p.nombre, 'Sin prioridad') AS nombre_prioridad,
                p.id_prioridad AS id_prioridad,
                COALESCE(e.nombre, 'Sin estado') AS nombre_estado,
                e.id_estado AS id_estado,
                u_sol.nombre AS solicitante_nombre,
                u_age.nombre AS agente_nombre,
                t.fecha_creacion,
                t.fecha_actualizacion
            FROM tickets t
            LEFT JOIN categorias c ON t.id_categoria = c.id_categoria
            LEFT JOIN prioridades p ON t.id_prioridad = p.id_prioridad
            LEFT JOIN estados e ON t.id_estado = e.id_estado
            LEFT JOIN usuarios u_sol ON t.id_solicitante = u_sol.id_usuario
            LEFT JOIN usuarios u_age ON t.id_agente = u_age.id_usuario
            ORDER BY t.id_prioridad DESC, t.fecha_creacion DESC
        ";
        
        $resultado = mysqli_query($this->conexion, $sql);

        if (!$resultado) {
            return [];
        }

        $tickets = [];
        while ($fila = mysqli_fetch_assoc($resultado)) {
            $tickets[] = $fila;
        }

        return $tickets;
    }

}