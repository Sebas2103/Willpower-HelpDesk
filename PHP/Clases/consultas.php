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

    public function obtenerMisTickets(int $id_usuario): array
    {
        $sql = "
            SELECT
                t.id_ticket,
                t.id_agente,
                t.titulo,
                t.descripcion,
                sol.nombre   AS solicitante,
                c.nombre     AS categoria,
                p.nombre     AS prioridad,
                e.nombre     AS estado,
                COALESCE(ag.nombre, 'Sin asignar') AS agente,
                t.prioridad_paciente,
                t.fecha_creacion
            FROM tickets t
            INNER JOIN usuarios sol ON t.id_solicitante = sol.id_usuario
            INNER JOIN categorias c ON t.id_categoria = c.id_categoria
            INNER JOIN prioridades p ON t.id_prioridad = p.id_prioridad
            INNER JOIN estados e ON t.id_estado = e.id_estado
            LEFT  JOIN usuarios ag ON t.id_agente = ag.id_usuario
            WHERE t.id_agente = ?
            ORDER BY p.nivel DESC, t.fecha_creacion ASC
        ";

        $preparacion = mysqli_prepare($this->conexion, $sql);
        if (!$preparacion) return [];

        mysqli_stmt_bind_param($preparacion, "i", $id_usuario);
        mysqli_stmt_execute($preparacion);
        $resultado = mysqli_stmt_get_result($preparacion);
        if (!$resultado) return [];

        $tickets = [];
        while ($fila = mysqli_fetch_assoc($resultado)) {
            $tickets[] = $fila;
        }
        return $tickets;
    }

    public function obtenerMisTicketsResueltos(int $id): array
    {
        $sql = "
            SELECT
                t.id_ticket,
                t.titulo,
                sol.nombre AS solicitante,
                c.nombre   AS categoria,
                e.nombre   AS estado,
                t.fecha_creacion
            FROM tickets t
            INNER JOIN usuarios sol ON t.id_solicitante = sol.id_usuario
            INNER JOIN categorias c ON t.id_categoria = c.id_categoria
            INNER JOIN estados e ON t.id_estado = e.id_estado
            WHERE t.id_agente = ? AND t.id_estado IN (5, 6)
            ORDER BY t.fecha_creacion DESC
        ";

        $preparacion = mysqli_prepare($this->conexion, $sql);
        if (!$preparacion) return [];

        mysqli_stmt_bind_param($preparacion, "i", $id);
        mysqli_stmt_execute($preparacion);
        $resultado = mysqli_stmt_get_result($preparacion);
        if (!$resultado) return [];

        $tickets = [];
        while ($fila = mysqli_fetch_assoc($resultado)) {
            $tickets[] = $fila;
        }
        return $tickets;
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

    public function llamar_tarjetaAgente(int $id_agente): array
    {
        $sql = "
            SELECT
                COALESCE(SUM(t.id_estado = 3), 0)              AS por_iniciar,
                COALESCE(SUM(t.id_estado = 4), 0)              AS en_proceso,
                COALESCE(SUM(t.id_estado IN (5, 6)), 0)        AS resueltos,
                COALESCE(SUM(t.id_estado IN (3, 4) AND t.prioridad_paciente = 1), 0) AS pacientes
            FROM tickets t
            WHERE t.id_agente = ?
        ";

        $preparacion = mysqli_prepare($this->conexion, $sql);
        if (!$preparacion) {
            throw new RuntimeException("No se pudo preparar la consulta de resumen del agente.");
        }

        mysqli_stmt_bind_param($preparacion, "i", $id_agente);
        if (!mysqli_stmt_execute($preparacion)) {
            throw new RuntimeException("No se pudo consultar el resumen del agente.");
        }

        $resultado = mysqli_stmt_get_result($preparacion);
        $tarjeta   = mysqli_fetch_assoc($resultado);
        mysqli_stmt_close($preparacion);

        return $tarjeta ?: ['por_iniciar' => 0, 'en_proceso' => 0, 'resueltos' => 0, 'pacientes' => 0];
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
        return $this->consultarTickets(null);
    }

    public function obtenerTicketsDeSolicitante(int $idSolicitante): array
    {
        return $this->consultarTickets($idSolicitante);
    }

    private function consultarTickets(?int $idSolicitante): array
    {
        $filtroSolicitante = $idSolicitante === null ? "" : "WHERE t.id_solicitante = ?";
        $sql = "
            SELECT
                t.id_ticket,
                t.id_agente,
                t.titulo,
                t.descripcion         AS ticket_descripcion,
                COALESCE(c.nombre, 'Sin categoria')  AS nombre_categoria,
                COALESCE(p.nombre, 'Sin prioridad')  AS nombre_prioridad,
                p.id_prioridad,
                COALESCE(e.nombre, 'Sin estado')     AS nombre_estado,
                e.id_estado,
                u_sol.nombre          AS solicitante_nombre,
                u_age.nombre          AS agente_nombre,
                t.fecha_creacion,
                t.fecha_actualizacion
            FROM tickets t
            LEFT JOIN categorias c ON t.id_categoria = c.id_categoria
            LEFT JOIN prioridades p ON t.id_prioridad = p.id_prioridad
            LEFT JOIN estados e ON t.id_estado = e.id_estado
            LEFT JOIN usuarios u_sol ON t.id_solicitante = u_sol.id_usuario
            LEFT JOIN usuarios u_age ON t.id_agente = u_age.id_usuario
            $filtroSolicitante
            ORDER BY t.id_prioridad DESC, t.fecha_creacion DESC
        ";

        if ($idSolicitante === null) {
            $resultado = mysqli_query($this->conexion, $sql);
        } else {
            $preparacion = mysqli_prepare($this->conexion, $sql);
            if (!$preparacion) return [];
            mysqli_stmt_bind_param($preparacion, "i", $idSolicitante);
            mysqli_stmt_execute($preparacion);
            $resultado = mysqli_stmt_get_result($preparacion);
        }

        if (!$resultado) return [];

        $tickets = [];
        while ($fila = mysqli_fetch_assoc($resultado)) {
            $tickets[] = $fila;
        }
        return $tickets;
    }
}
