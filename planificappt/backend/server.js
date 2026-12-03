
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
    dateStrings: true
})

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
        console.error(error)
        res.status(500).json({
            error: 'Error al conectar con MySQL'
        })
    }
})

// GET: obtener todas las tareas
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
                    ejercicios: fila.ejercicios,
                    horaProgramada: fila.hora_programada || 'Sesión actual',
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
        console.error(error)
        res.status(500).json({
            error: 'Error al obtener las tareas'
        })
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

    // Preparar los valores predeterminados
    const numeroEjercicios =
        ejercicios === undefined || ejercicios === null || ejercicios === ''
            ? 1
            : Number(ejercicios)

    if (!Number.isInteger(numeroEjercicios) || numeroEjercicios < 1) {
        return res.status(400).json({
            error: 'El número de ejercicios debe ser un entero positivo'
        })
    }

    const hora =
        typeof horaProgramada === 'string' && horaProgramada.trim()
            ? horaProgramada.trim()
            : 'Sesión actual'

    // Comprobar los campos obligatorios
    if (typeof title !== 'string' || !title.trim() || typeof priority !== 'string' || !priority.trim()) {
        return res.status(400).json({
            error: 'El título y la prioridad son obligatorios'
        })
    }

    let fechaLimite = null
    if (dueDate !== undefined && dueDate !== null && dueDate !== '') {
        if (typeof dueDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate.trim())) {
            return res.status(400).json({
                error: 'La fecha límite debe tener el formato YYYY-MM-DD'
            })
        }
        fechaLimite = dueDate.trim()
    }

    const moduloNombre = typeof module === 'string' ? module.trim() : ''
    const prioridadNombre = priority.trim()

    let connection

    try {
        connection = await db.getConnection()
        await connection.beginTransaction()

        // Buscar el ID del módulo
        let idModulo = null

        if (moduloNombre) {
            const [modulos] = await connection.query(
                'SELECT id_modulo FROM modulos WHERE nombre = ?',
                [moduloNombre]
            )

            if (modulos.length === 0) {
                await connection.rollback()

                return res.status(400).json({
                    error: 'Módulo no encontrado'
                })
            }

            idModulo = modulos[0].id_modulo
        }

        // Buscar el ID de la prioridad
        const [prioridades] = await connection.query(
            'SELECT id_prioridad FROM prioridades WHERE nombre = ?',
            [prioridadNombre]
        )

        if (prioridades.length === 0) {
            await connection.rollback()

            return res.status(400).json({
                error: 'Prioridad no encontrada'
            })
        }

        const idPrioridad = prioridades[0].id_prioridad

        // Insertar la tarea
        const [resultado] = await connection.query(
            `INSERT INTO tareas
                (titulo, descripcion, fecha_limite, completada, ejercicios, hora_programada, id_modulo, id_prioridad)
            VALUES (?, ?, ?, FALSE, ?, ?, ?, ?)`,
            [
                title.trim(),
                typeof description === 'string' && description.trim() ? description.trim() : null,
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

            const [filas] = await connection.query(
                'SELECT id_etiqueta FROM etiquetas WHERE nombre = ?',
                [etiqueta]
            )

            await connection.query(
                'INSERT INTO tarea_etiqueta (id_tarea, id_etiqueta) VALUES (?, ?)',
                [idTarea, filas[0].id_etiqueta]
            )
        }

        await connection.commit()

        res.status(201).json({
            mensaje: 'Tarea creada correctamente',
            id: idTarea
        })

    } catch (error) {
        if (connection) await connection.rollback()

        console.error(error)

        res.status(500).json({
            error: 'Error al crear la tarea'
        })

    } finally {
        if (connection) connection.release()
    }
})

// DELETE: eliminar una tarea
app.delete('/mistareas/:id', async (req, res) => {
    let connection

    try {
        const id = Number(req.params.id)

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                error: 'El identificador no es válido'
            })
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
            return res.status(404).json({
                error: 'No se encontró la tarea'
            })
        }

        await connection.commit()

        res.json({
            mensaje: 'Tarea eliminada correctamente'
        })

    } catch (error) {
        if (connection) await connection.rollback()
        console.error(error)

        res.status(500).json({
            error: 'Error al eliminar la tarea'
        })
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
            return res.status(400).json({
                error: 'El identificador no es válido'
            })
        }

        if (typeof completed !== 'boolean') {
            return res.status(400).json({
                error: 'El campo completed debe ser true o false'
            })
        }

        // Comprobar que la tarea existe
        const [tareas] = await db.query(
            'SELECT id_tarea FROM tareas WHERE id_tarea = ?',
            [id]
        )

        if (tareas.length === 0) {
            return res.status(404).json({
                error: 'No se encontró la tarea'
            })
        }

        // Actualizar su estado
        await db.query(
            'UPDATE tareas SET completada = ? WHERE id_tarea = ?',
            [completed, id]
        )

        res.json({
            mensaje: 'Tarea actualizada correctamente'
        })

    } catch (error) {
        console.error(error)

        res.status(500).json({
            error: 'Error al actualizar la tarea'
        })
    }
})

// Iniciar el servidor
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor funcionando en el puerto ${PORT}`)
})
