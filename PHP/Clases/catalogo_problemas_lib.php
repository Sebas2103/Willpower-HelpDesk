<?php
class catalogo_problemas_lib
{
    private const PROBLEMAS = [
        ['clave' => 'equipo_no_inicia', 'titulo' => 'La computadora no enciende o no inicia', 'categoria' => ['hardware', 'equipo', 'computadora'], 'prioridad' => 'alta'],
        ['clave' => 'equipo_lento', 'titulo' => 'Computadora lenta o bloqueada', 'categoria' => ['hardware', 'equipo', 'computadora'], 'prioridad' => 'media'],
        ['clave' => 'pantalla', 'titulo' => 'Problema con pantalla, monitor o imagen', 'categoria' => ['hardware', 'equipo', 'computadora'], 'prioridad' => 'media'],
        ['clave' => 'teclado_mouse', 'titulo' => 'Teclado o mouse no funciona', 'categoria' => ['hardware', 'equipo', 'computadora'], 'prioridad' => 'baja'],
        ['clave' => 'impresora', 'titulo' => 'Impresora no imprime o presenta una falla', 'categoria' => ['impresora', 'hardware', 'equipo'], 'prioridad' => 'media'],
        ['clave' => 'scanner', 'titulo' => 'Escáner no funciona', 'categoria' => ['escáner', 'scanner', 'hardware', 'equipo'], 'prioridad' => 'media'],
        ['clave' => 'sin_internet', 'titulo' => 'Sin conexión a internet o a la red', 'categoria' => ['red', 'internet', 'conectividad'], 'prioridad' => 'alta'],
        ['clave' => 'wifi', 'titulo' => 'Problema de conexión Wi-Fi', 'categoria' => ['red', 'wifi', 'internet', 'conectividad'], 'prioridad' => 'media'],
        ['clave' => 'sistema_caido', 'titulo' => 'Sistema o aplicación no disponible', 'categoria' => ['software', 'sistema', 'aplicación'], 'prioridad' => 'alta'],
        ['clave' => 'error_sistema', 'titulo' => 'Error al usar un sistema o aplicación', 'categoria' => ['software', 'sistema', 'aplicación'], 'prioridad' => 'media'],
        ['clave' => 'instalar_programa', 'titulo' => 'Instalación o actualización de un programa', 'categoria' => ['software', 'sistema', 'aplicación'], 'prioridad' => 'baja'],
        ['clave' => 'correo_acceso', 'titulo' => 'No puedo ingresar al correo institucional', 'categoria' => ['correo', 'cuenta', 'acceso'], 'prioridad' => 'media'],
        ['clave' => 'correo_envio', 'titulo' => 'Problema para enviar o recibir correos', 'categoria' => ['correo', 'cuenta', 'acceso'], 'prioridad' => 'media'],
        ['clave' => 'contrasena', 'titulo' => 'Restablecer contraseña o desbloquear cuenta', 'categoria' => ['acceso', 'cuenta', 'contraseña'], 'prioridad' => 'media'],
        ['clave' => 'permisos', 'titulo' => 'Solicitud de acceso o permisos a un sistema', 'categoria' => ['acceso', 'cuenta', 'permisos'], 'prioridad' => 'baja'],
        ['clave' => 'telefono', 'titulo' => 'Teléfono o extensión no funciona', 'categoria' => ['telefonía', 'teléfono', 'hardware'], 'prioridad' => 'media'],
        ['clave' => 'videoconferencia', 'titulo' => 'Problema de audio o video en una reunión', 'categoria' => ['software', 'red', 'audio', 'video'], 'prioridad' => 'baja'],
        ['clave' => 'sistema_clinico', 'titulo' => 'Falla en sistema clínico o expediente', 'categoria' => ['sistema', 'software', 'clínico'], 'prioridad' => 'alta'],
        ['clave' => 'sistema_critico', 'titulo' => 'Sistema clínico detenido y afecta la atención', 'categoria' => ['sistema', 'software', 'clínico'], 'prioridad' => 'critica'],
        ['clave' => 'respaldo_datos', 'titulo' => 'Problema con archivos, respaldo o recuperación de datos', 'categoria' => ['datos', 'almacenamiento', 'software'], 'prioridad' => 'alta'],
        ['clave' => 'seguridad', 'titulo' => 'Aviso o incidente de seguridad informática', 'categoria' => ['seguridad', 'acceso', 'sistema'], 'prioridad' => 'alta'],
        ['clave' => 'equipo_nuevo', 'titulo' => 'Configuración de equipo o usuario nuevo', 'categoria' => ['hardware', 'equipo', 'acceso'], 'prioridad' => 'baja'],
        ['clave' => 'periferico', 'titulo' => 'Falla de otro accesorio o periférico', 'categoria' => ['hardware', 'equipo'], 'prioridad' => 'baja'],
        ['clave' => 'solicitud_general', 'titulo' => 'Otra solicitud de soporte tecnológico', 'categoria' => ['general', 'otros', 'soporte'], 'prioridad' => 'media'],
    ];

    public static function obtener(mysqli $conexion): array
    {
        $resultadoCategorias = $conexion->query("SELECT id_categoria, nombre FROM categorias ORDER BY id_categoria");
        $categorias = $resultadoCategorias->fetch_all(MYSQLI_ASSOC);
        $resultadoPrioridades = $conexion->query("SELECT id_prioridad, nombre, nivel FROM prioridades ORDER BY nivel DESC");
        $prioridades = $resultadoPrioridades->fetch_all(MYSQLI_ASSOC);

        if (!$categorias || !$prioridades) {
            throw new RuntimeException("No hay categorías o prioridades configuradas para los tickets.");
        }

        $catalogo = [];
        foreach (self::PROBLEMAS as $problema) {
            $categoria = self::buscarCategoria($categorias, $problema['categoria']);
            $prioridad = self::buscarPrioridad($prioridades, $problema['prioridad']);
            $catalogo[] = $problema + [
                'id_categoria' => (int) $categoria['id_categoria'],
                'nombre_categoria' => $categoria['nombre'],
                'id_prioridad' => (int) $prioridad['id_prioridad'],
                'nombre_prioridad' => $prioridad['nombre'],
            ];
        }

        return $catalogo;
    }

    private static function buscarCategoria(array $categorias, array $palabras): array
    {
        foreach ($categorias as $categoria) {
            $nombre = self::normalizar($categoria['nombre']);
            foreach ($palabras as $palabra) {
                if (strpos($nombre, self::normalizar($palabra)) !== false) {
                    return $categoria;
                }
            }
        }

        foreach ($categorias as $categoria) {
            if (in_array(self::normalizar($categoria['nombre']), ['general', 'otro', 'otros', 'soporte'], true)) {
                return $categoria;
            }
        }

        return $categorias[0];
    }

    private static function buscarPrioridad(array $prioridades, string $nivel): array
    {
        $palabras = [
            'critica' => ['critica', 'urgente'],
            'alta' => ['alta'],
            'media' => ['media', 'normal'],
            'baja' => ['baja'],
        ][$nivel];

        foreach ($prioridades as $prioridad) {
            $nombre = self::normalizar($prioridad['nombre']);
            foreach ($palabras as $palabra) {
                if (strpos($nombre, $palabra) !== false) {
                    return $prioridad;
                }
            }
        }

        $indice = [
            'critica' => 0,
            'alta' => 1,
            'media' => (int) floor((count($prioridades) - 1) / 2),
            'baja' => count($prioridades) - 1,
        ][$nivel];

        return $prioridades[min($indice, count($prioridades) - 1)];
    }

    private static function normalizar(string $texto): string
    {
        $texto = strtolower($texto);
        return strtr($texto, [
            'á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u',
            'ü' => 'u', 'ñ' => 'n',
            'Á' => 'a', 'É' => 'e', 'Í' => 'i', 'Ó' => 'o', 'Ú' => 'u',
            'Ü' => 'u', 'Ñ' => 'n',
        ]);
    }
}
