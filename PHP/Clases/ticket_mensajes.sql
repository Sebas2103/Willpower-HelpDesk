-- Ejecutar una vez en la base de datos mesa_ayuda_armonia.
CREATE TABLE IF NOT EXISTS ticket_mensajes (
    id_mensaje BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    id_ticket INT NOT NULL,
    id_usuario INT NOT NULL,
    mensaje TEXT NOT NULL,
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id_mensaje),
    INDEX idx_ticket_mensajes_ticket_fecha (id_ticket, fecha_creacion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
