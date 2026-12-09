
const path = require('path')
require('dotenv').config({ path: path.join(__dirname, '.env') })

const express = require('express')
const cors = require('cors')
const mysql = require('mysql2/promise')

const app = express()
const PORT = Number(process.env.PORT) || 3000

app.use(cors())
app.use(express.json())

// Conexión con MySQL
const db = mysql.createPool({
    host: process.env.MYSQL_HOST || 'localhost',
    port: Number(process.env.MYSQL_PORT) || 3306,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE || 'planificappt',
    allowPublicKeyRetrieval: true,
    dateStrings: true,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
})

function formatearSegundos(totalSegundos) {
    const total = Math.max(0, Number(totalSegundos) || 0)
    const minutos = Math.floor(total / 60)
    const segundos = total % 60
    return minutos > 0 ? `${minutos}m ${segundos}s` : `${segundos}s`
}

// Ruta principal
app.get('/', (req, res) => {
    res.send('API de PlanificAppt funcionando')
})

// Comprobar conexión con MySQL
app.get('/prueba-db', async (req, res) => {
    try {
        const [resultados] = await db.query(
            'SELECT COUNT(*) AS total FROM tareas'
        )
        res.json(resultados[0])
    } catch (error) {
        console.error('Error en /prueba-db:', error)
        res.status(500).json({ error: 'Error al conectar con MySQL' })
    }
})

// GET: obtener las tareas compartidas
app.get('/mistareas', async (req, res) => {
    try {
        const [filas] = await db.query(`
            SELECT
                t.id_tarea,
                t.titulo,
                t.descripcion,
                t.fecha_limite,
                t.completada,
                t.ejercicios,
                t.hora_programada,
                t.ejercicios_hechos,
                t.tiempo_acumulado_segundos,
                m.nombre AS modulo,
                p.nombre AS prioridad,
                e.nombre AS etiqueta
            FROM tareas t
            LEFT JOIN modulos m
                ON t.id_modulo = m.id_modulo
            LEFT JOIN prioridades p
                ON t.id_prioridad = p.id_prioridad
            LEFT JOIN tarea_etiqueta te
                ON t.id_tarea = te.id_tarea
            LEFT JOIN etiquetas e
                ON te.id_etiqueta = e.id_etiqueta
            ORDER BY t.id_tarea DESC
        `)

        // Agrupar las filas para obtener una tarea con todas sus etiquetas
        const tareasMap = new Map()

        for (const fila of filas) {
            if (!tareasMap.has(fila.id_tarea)) {
                tareasMap.set(fila.id_tarea, {
                    id: fila.id_tarea,
                    title: fila.titulo,
                    description: fila.descripcion,
                    dueDate: fila.fecha_limite,
                    completed: Boolean(fila.completada),
                    ejercicios: Number(fila.ejercicios) || 1,
                    horaProgramada: fila.hora_programada || 'Sesión actual',
                    ejerciciosHechos: Number(fila.ejercicios_hechos) || 0,
                    tiempoAcumuladoSegundos: Number(fila.tiempo_acumulado_segundos) || 0,
                    module: fila.modulo,
                    priority: fila.prioridad,
                    tags: []
                })
            }

            const tarea = tareasMap.get(fila.id_tarea)

            if (fila.etiqueta && !tarea.tags.includes(fila.etiqueta)) {
                tarea.tags.push(fila.etiqueta)
            }
        }

        res.json(Array.from(tareasMap.values()))

    } catch (error) {
        console.error('Error en GET /mistareas:', error)
        res.status(500).json({ error: 'Error al obtener las tareas' })
    }
})

// POST: crear una tarea
app.post('/mistareas', async (req, res) => {
    const {
        title,
        description,
        dueDate,
        module,
        priority,
        tags,
        ejercicios,
        horaProgramada
    } = req.body

    const numeroEjercicios =
        ejercicios === undefined || ejercicios === null || ejercicios === ''
            ? 1
            : Number(ejercicios)

    if (!Number.isInteger(numeroEjercicios) ||
        numeroEjercicios < 1 || numeroEjercicios > 50) {
        return res.status(400).json({
            error: 'El número de ejercicios debe ser un entero entre 1 y 50'
        })
    }

    if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ error: 'El título es obligatorio' })
    }

    if (typeof priority !== 'string' || !priority.trim()) {
        return res.status(400).json({ error: 'La prioridad es obligatoria' })
    }

    let fechaLimite = null

    if (dueDate !== undefined && dueDate !== null && dueDate !== '') {
        if (typeof dueDate !== 'string' ||
            !/^\d{4}-\d{2}-\d{2}$/.test(dueDate.trim())) {
            return res.status(400).json({
                error: 'La fecha límite debe tener el formato YYYY-MM-DD'
            })
        }
        fechaLimite = dueDate.trim()
    }

    const moduloNombre = typeof module === 'string' ? module.trim() : ''
    const prioridadNombre = priority.trim()

    const hora = typeof horaProgramada === 'string' && horaProgramada.trim()
        ? horaProgramada.trim()
        : 'Sesión actual'

    let connection

    try {
        connection = await db.getConnection()
        await connection.beginTransaction()

        // Buscar el módulo. Es opcional.
        let idModulo = null

        if (moduloNombre) {
            const [modulos] = await connection.query(
                'SELECT id_modulo FROM modulos WHERE nombre = ?',
                [moduloNombre]
            )

            if (modulos.length === 0) {
                await connection.rollback()
                return res.status(400).json({ error: 'Módulo no encontrado' })
            }

            idModulo = modulos[0].id_modulo
        }

        // Buscar la prioridad
        const [prioridades] = await connection.query(
            'SELECT id_prioridad FROM prioridades WHERE nombre = ?',
            [prioridadNombre]
        )

        if (prioridades.length === 0) {
            await connection.rollback()
            return res.status(400).json({ error: 'Prioridad no encontrada' })
        }

        const idPrioridad = prioridades[0].id_prioridad

        // Insertar la tarea
        const [resultado] = await connection.query(
            `INSERT INTO tareas
                (titulo, descripcion, fecha_limite, completada, ejercicios,
                 hora_programada, ejercicios_hechos, tiempo_acumulado_segundos,
                 id_modulo, id_prioridad)
             VALUES (?, ?, ?, FALSE, ?, ?, 0, 0, ?, ?)`,
            [
                title.trim(),
                typeof description === 'string' && description.trim()
                    ? description.trim()
                    : null,
                fechaLimite,
                numeroEjercicios,
                hora,
                idModulo,
                idPrioridad
            ]
        )

        const idTarea = resultado.insertId

        // Preparar las etiquetas recibidas
        const etiquetasRecibidas = Array.isArray(tags)
            ? tags
            : typeof tags === 'string'
                ? tags.split(',')
                : []

        const etiquetas = [...new Set(
            etiquetasRecibidas
                .map(etiqueta => String(etiqueta).trim())
                .filter(etiqueta => etiqueta !== '')
        )]

        // Insertar las etiquetas y relacionarlas con la tarea
        for (const etiqueta of etiquetas) {
            await connection.query(
                'INSERT IGNORE INTO etiquetas (nombre) VALUES (?)',
                [etiqueta]
            )

            const [filasEtiqueta] = await connection.query(
                'SELECT id_etiqueta FROM etiquetas WHERE nombre = ?',
                [etiqueta]
            )

            await connection.query(
                'INSERT INTO tarea_etiqueta (id_tarea, id_etiqueta) VALUES (?, ?)',
                [idTarea, filasEtiqueta[0].id_etiqueta]
            )
        }

        await connection.commit()

        res.status(201).json({
            mensaje: 'Tarea creada correctamente',
            id: idTarea
        })

    } catch (error) {
        if (connection) await connection.rollback()

        console.error('Error en POST /mistareas:', error)
        res.status(500).json({ error: 'Error al crear la tarea' })

    } finally {
        if (connection) connection.release()
    }
})

// PUT: guardar el progreso de una tarea
app.put('/mistareas/:id/progreso', async (req, res) => {
    try {
        const id = Number(req.params.id)
        const { ejerciciosHechos, segundosSesion, completed } = req.body

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ error: 'El identificador no es válido' })
        }

        const hechos = Number(ejerciciosHechos)
        const segundos = segundosSesion === undefined ? 0 : Number(segundosSesion)

        if (!Number.isInteger(hechos) || hechos < 0) {
            return res.status(400).json({
                error: 'Los ejercicios realizados no son válidos'
            })
        }

        if (!Number.isInteger(segundos) || segundos < 0) {
            return res.status(400).json({
                error: 'El tiempo de sesión no es válido'
            })
        }

        const [tareas] = await db.query(
            'SELECT ejercicios FROM tareas WHERE id_tarea = ?',
            [id]
        )

        if (tareas.length === 0) {
            return res.status(404).json({ error: 'No se encontró la tarea' })
        }

        const totalEjercicios = Number(tareas[0].ejercicios) || 1
        const hechosAjustados = Math.min(hechos, totalEjercicios)
        const estaCompletada = Boolean(completed) ||
            hechosAjustados >= totalEjercicios

        await db.query(
            `UPDATE tareas
             SET ejercicios_hechos = ?,
                 tiempo_acumulado_segundos = tiempo_acumulado_segundos + ?,
                 completada = ?
             WHERE id_tarea = ?`,
            [hechosAjustados, segundos, estaCompletada, id]
        )

        res.json({ mensaje: 'Progreso actualizado correctamente' })

    } catch (error) {
        console.error('Error en PUT /mistareas/:id/progreso:', error)
        res.status(500).json({ error: 'Error al guardar el progreso' })
    }
})

// GET: consultar el historial compartido
app.get('/sesiones', async (req, res) => {
    try {
        const [filas] = await db.query(`
            SELECT
                id_sesion,
                id_tarea,
                titulo,
                asignatura,
                ejercicios_sesion,
                progreso_total,
                es_completa,
                tramo_horario,
                tiempo_total_segundos,
                notas,
                dificultad
            FROM sesiones
            ORDER BY id_sesion DESC
        `)

        const historial = filas.map(fila => {
            const ejerciciosSesion = Number(fila.ejercicios_sesion) || 0
            const tiempoTotalSegundos = Number(fila.tiempo_total_segundos) || 0

            const mediaSeg = ejerciciosSesion > 0
                ? (tiempoTotalSegundos / ejerciciosSesion).toFixed(1)
                : null

            const mediaMin = ejerciciosSesion > 0
                ? (tiempoTotalSegundos / ejerciciosSesion / 60).toFixed(2)
                : null

            return {
                id: fila.id_sesion,
                tareaOriginalId: fila.id_tarea,
                titulo: fila.titulo,
                asignatura: fila.asignatura,
                ejerciciosSesion,
                progresoTotal: fila.progreso_total,
                esCompleta: Boolean(fila.es_completa),
                tramoHorario: fila.tramo_horario,
                tiempoTotalSegundos,
                tiempoTotalFormateado: formatearSegundos(tiempoTotalSegundos),
                mediaSeg,
                mediaMin,
                notas: fila.notas,
                dificultad: fila.dificultad
            }
        })

        res.json(historial)

    } catch (error) {
        console.error('Error en GET /sesiones:', error)
        res.status(500).json({ error: 'Error al obtener el historial de sesiones' })
    }
})

// POST: guardar una sesión del temporizador
app.post('/sesiones', async (req, res) => {
    const {
        tareaOriginalId,
        titulo,
        asignatura,
        ejerciciosSesion,
        progresoTotal,
        esCompleta,
        tramoHorario,
        tiempoTotalSegundos,
        notas,
        dificultad
    } = req.body

    const idTarea = Number(tareaOriginalId)
    const idTareaValido = Number.isInteger(idTarea) && idTarea > 0
        ? idTarea
        : null

    const numeroEjercicios = Number(ejerciciosSesion)
    const segundos = Number(tiempoTotalSegundos)

    if (typeof titulo !== 'string' || !titulo.trim()) {
        return res.status(400).json({
            error: 'El título de la sesión es obligatorio'
        })
    }

    if (!Number.isInteger(numeroEjercicios) || numeroEjercicios < 0 ||
        !Number.isInteger(segundos) || segundos < 0) {
        return res.status(400).json({
            error: 'Los ejercicios o el tiempo de la sesión no son válidos'
        })
    }

    try {
        const [resultado] = await db.query(
            `INSERT INTO sesiones
                (id_tarea, titulo, asignatura, ejercicios_sesion, progreso_total,
                 es_completa, tramo_horario, tiempo_total_segundos, notas, dificultad)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                idTareaValido,
                titulo.trim(),
                typeof asignatura === 'string' ? asignatura : null,
                numeroEjercicios,
                typeof progresoTotal === 'string' ? progresoTotal : null,
                Boolean(esCompleta),
                typeof tramoHorario === 'string' ? tramoHorario : null,
                segundos,
                typeof notas === 'string' ? notas : null,
                typeof dificultad === 'string' ? dificultad : null
            ]
        )

        res.status(201).json({
            mensaje: 'Sesión guardada correctamente',
            id: resultado.insertId
        })

    } catch (error) {
        console.error('Error en POST /sesiones:', error)
        res.status(500).json({ error: 'Error al guardar la sesión' })
    }
})

// DELETE: eliminar una tarea (se conserva su historial de sesiones)
app.delete('/mistareas/:id', async (req, res) => {
    let connection

    try {
        const id = Number(req.params.id)

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ error: 'El identificador no es válido' })
        }

        connection = await db.getConnection()
        await connection.beginTransaction()

        await connection.query(
            'DELETE FROM tarea_etiqueta WHERE id_tarea = ?',
            [id]
        )

        const [resultado] = await connection.query(
            'DELETE FROM tareas WHERE id_tarea = ?',
            [id]
        )

        if (resultado.affectedRows === 0) {
            await connection.rollback()
            return res.status(404).json({ error: 'No se encontró la tarea' })
        }

        await connection.commit()
        res.json({ mensaje: 'Tarea eliminada correctamente' })

    } catch (error) {
        if (connection) await connection.rollback()

        console.error('Error en DELETE /mistareas/:id:', error)
        res.status(500).json({ error: 'Error al eliminar la tarea' })

    } finally {
        if (connection) connection.release()
    }
})

// PUT: actualizar el estado de una tarea
app.put('/mistareas/:id', async (req, res) => {
    try {
        const id = Number(req.params.id)
        const { completed } = req.body

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ error: 'El identificador no es válido' })
        }

        if (typeof completed !== 'boolean') {
            return res.status(400).json({
                error: 'El campo completed debe ser true o false'
            })
        }

        const [tareas] = await db.query(
            'SELECT ejercicios FROM tareas WHERE id_tarea = ?',
            [id]
        )

        if (tareas.length === 0) {
            return res.status(404).json({ error: 'No se encontró la tarea' })
        }

        const ejerciciosHechos = completed ? Number(tareas[0].ejercicios) : 0

        await db.query(
            'UPDATE tareas SET completada = ?, ejercicios_hechos = ? WHERE id_tarea = ?',
            [completed, ejerciciosHechos, id]
        )

        res.json({ mensaje: 'Tarea actualizada correctamente' })

    } catch (error) {
        console.error('Error en PUT /mistareas/:id:', error)
        res.status(500).json({ error: 'Error al actualizar la tarea' })
    }
})

// Iniciar el servidor para permitir conexiones desde la Wi-Fi
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor de PlanificAppt funcionando en el puerto ${PORT}`)
})
