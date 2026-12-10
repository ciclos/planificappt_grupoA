USE planificappt;

-- Ejecutar UNA SOLA VEZ sobre la base de datos que ya tiene las tablas tareas y sesiones.
-- Guarda el inicio, el fin y la duración total transcurrida de cada tarea.
ALTER TABLE tareas
    ADD COLUMN tipo VARCHAR(150) NULL,
    ADD COLUMN fecha_inicio DATETIME(3) NULL,
    ADD COLUMN fecha_fin DATETIME(3) NULL,
    ADD COLUMN tiempo_tardado_segundos INT UNSIGNED NOT NULL DEFAULT 0;

-- Amplía el historial para conservar una copia de las fechas y la categoría
-- incluso si más adelante se elimina la tarea original.
ALTER TABLE sesiones
    ADD COLUMN tipo VARCHAR(150) NULL,
    ADD COLUMN fecha_inicio DATETIME(3) NULL,
    ADD COLUMN fecha_fin DATETIME(3) NULL;
