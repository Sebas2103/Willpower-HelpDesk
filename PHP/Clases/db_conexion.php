<?php
class db_conexion
{
    // Lee las credenciales de variables de entorno.
    // Si no están definidas (entorno local sin .env) usa los valores de desarrollo por defecto.
    private string $servidor;
    private string $usuario;
    private string $password;
    private string $dbname;
    public readonly mysqli $conexion;

    public function __construct()
    {
        $this->servidor = (string) (getenv('DB_HOST') ?: 'localhost');
        $this->usuario  = (string) (getenv('DB_USER') ?: 'root');
        $this->password = (string) (getenv('DB_PASS') ?: '');
        $this->dbname   = (string) (getenv('DB_NAME') ?: 'mesa_ayuda_armonia');

        $this->conexion = mysqli_connect(
            $this->servidor,
            $this->usuario,
            $this->password,
            $this->dbname
        );

        if (!$this->conexion) {
            die("La conexión ha fallado: " . mysqli_connect_error());
        }
    }
}
