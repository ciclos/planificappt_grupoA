USE planificappt;

-- Añade el progreso total de ejercicios y el tiempo acumulado a cada tarea.
-- Ejecutar este ALTER TABLE una sola vez.
ALTER TABLE tareas
    ADD COLUMN ejercicios_hechos INT NOT NULL DEFAULT 0,
    ADD COLUMN tiempo_acumulado_segundos INT NOT NULL DEFAULT 0;

-- Guarda el historial de sesiones compartido por todas las integrantes.
-- Las columnas titulo y asignatura conservan una copia del texto aunque
-- la tarea original se elimine. En ese caso id_tarea pasa a NULL.
CREATE TABLE IF NOT EXISTS sesiones (
    id_sesion INT AUTO_INCREMENT PRIMARY KEY,
    id_tarea INT NULL,
    titulo VARCHAR(255) NOT NULL,
    asignatura VARCHAR(150) NULL,
    ejercicios_sesion INT NOT NULL DEFAULT 0,
    progreso_total VARCHAR(30) NULL,
    es_completa BOOLEAN NOT NULL DEFAULT FALSE,
    tramo_horario VARCHAR(100) NULL,
    tiempo_total_segundos INT NOT NULL DEFAULT 0,
    notas TEXT NULL,
    dificultad VARCHAR(20) NULL,
    fecha_sesion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sesiones_tareas
        FOREIGN KEY (id_tarea)
        REFERENCES tareas(id_tarea)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
