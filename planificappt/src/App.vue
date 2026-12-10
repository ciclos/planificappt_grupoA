<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import calendario from './components/calendario.vue'
import TaskForm from './components/TaskForm.vue'
import tiempoEstimado from './components/tiempoEstimado.vue'

// IMPORTANTE: esta es la IP del ordenador que hace de servidor en el hotspot.
// Si cambia la IP al volver a conectar el móvil, hay que actualizarla aquí.
const API_URL = 'http://192.168.246.26:3000'

const pantallaActual = ref('calendario')
const tasks = ref([])
const historialTareas = ref([])
const fechaSeleccionada = ref('')
const tareaActivaId = ref(null)
const cargando = ref(true)
const errorApi = ref('')
const guardandoTarea = ref(false)

function normalizarTarea(tarea) {
    const ejercicios = Math.max(1, Number(tarea.ejercicios) || 1)
    const ejerciciosHechos = Math.min(
        ejercicios,
        Math.max(0, Number(tarea.ejerciciosHechos) || 0)
    )

    return {
        ...tarea,
        id: Number(tarea.id),
        ejercicios,
        ejerciciosHechos,
        tiempoAcumuladoSegundos: Math.max(
            0,
            Number(tarea.tiempoAcumuladoSegundos) || 0
        ),
        fecha_inicio: tarea.fecha_inicio || null,
        fecha_fin: tarea.fecha_fin || null,
        tiempo_tardado_segundos: Math.max(0, Number(tarea.tiempo_tardado_segundos) || 0),
        horaProgramada: tarea.horaProgramada || 'Sesión actual',
        tags: Array.isArray(tarea.tags) ? tarea.tags : [],
        tipo: tarea.tipo || (Array.isArray(tarea.tags) && tarea.tags.length ? tarea.tags[0] : null),
        completed: Boolean(tarea.completed)
    }
}

async function solicitar(url, opciones = {}) {
    let respuesta

    try {
        respuesta = await fetch(`${API_URL}${url}`, {
            ...opciones,
            headers: {
                'Content-Type': 'application/json',
                ...(opciones.headers || {})
            }
        })
    } catch (error) {
        throw new Error(
            'No se ha podido contactar con la API. Comprueba que Node.js está funcionando y que todos estáis en el mismo hotspot.'
        )
    }

    const datos = await respuesta.json().catch(() => ({}))

    if (!respuesta.ok) {
        throw new Error(datos.error || datos.mensaje || `Error HTTP ${respuesta.status}`)
    }

    return datos
}

// Recupera las tareas compartidas desde MySQL a través de la API.
async function cargarTareas() {
    try {
        const datos = await solicitar('/mistareas')
        tasks.value = datos.map(normalizarTarea)
        errorApi.value = ''
        return true
    } catch (error) {
        console.error('Error al cargar las tareas:', error)
        errorApi.value = error.message
        return false
    }
}

// Recupera el historial compartido de sesiones.
async function cargarHistorial() {
    try {
        const datos = await solicitar('/sesiones')
        historialTareas.value = datos
        return true
    } catch (error) {
        console.error('Error al cargar el historial:', error)
        errorApi.value = error.message
        return false
    }
}

async function cargarDatos() {
    cargando.value = true
    await Promise.all([cargarTareas(), cargarHistorial()])
    cargando.value = false
}

// Al volver a la pestaña, se consultan otra vez los datos compartidos.
function actualizarAlVolver() {
    cargarDatos()
}

onMounted(() => {
    cargarDatos()
    window.addEventListener('focus', actualizarAlVolver)
})

onUnmounted(() => {
    window.removeEventListener('focus', actualizarAlVolver)
})

// Paso 1 -> Paso 2: seleccionar un día en el calendario.
function abrirFormularioConFecha(fechaISO) {
    fechaSeleccionada.value = fechaISO
    pantallaActual.value = 'formulario'
}

// Abrir una tarea existente en la pantalla de tiempo estimado.
function abrirSeguimientoConTarea(taskId) {
    tareaActivaId.value = Number(taskId)
    pantallaActual.value = 'seguimiento'
}

// CREATE: guardar la nueva tarea en MySQL mediante POST.
async function guardarYAbrirSeguimiento(taskData) {
    try {
        const resultado = await solicitar('/mistareas', {
            method: 'POST',
            body: JSON.stringify({
                title: taskData.title,
                description: taskData.description,
                dueDate: taskData.dueDate || fechaSeleccionada.value,
                module: taskData.module,
                tipo: taskData.tipo || 'Otro',
                priority: taskData.priority,
                tags: taskData.tags || []
            })
        })

        await cargarTareas()
        tareaActivaId.value = Number(resultado.id)
        pantallaActual.value = 'seguimiento'
    } catch (error) {
        console.error('Error al crear la tarea:', error)
        alert(`No se ha podido guardar la tarea: ${error.message}`)
    }
}

// DELETE: eliminar la tarea de MySQL y actualizar la lista compartida.
async function eliminarTarea(taskId) {
    const tarea = tasks.value.find(t => String(t.id) === String(taskId))
    const confirmado = window.confirm(
        `¿Quieres eliminar la tarea "${tarea?.title || 'seleccionada'}"?`
    )

    if (!confirmado) return

    try {
        await solicitar(`/mistareas/${encodeURIComponent(taskId)}`, {
            method: 'DELETE'
        })

        if (String(tareaActivaId.value) === String(taskId)) {
            tareaActivaId.value = null
        }

        await cargarTareas()
    } catch (error) {
        console.error('Error al eliminar la tarea:', error)
        alert(`No se ha podido eliminar la tarea: ${error.message}`)
    }
}

// INICIAR: registra la fecha de inicio compartida en MySQL.
async function iniciarTarea(payload) {
    if (!payload?.taskId || guardandoTarea.value) return

    guardandoTarea.value = true
    try {
        await solicitar(`/mistareas/${encodeURIComponent(payload.taskId)}/iniciar`, {
            method: 'PUT'
        })
        await cargarTareas()
    } catch (error) {
        console.error('Error al iniciar la tarea:', error)
        alert(`No se ha podido iniciar la tarea: ${error.message}`)
    } finally {
        guardandoTarea.value = false
    }
}

// CANCELAR INICIO: restablece una tarea a pendiente si se inició por error.
async function cancelarInicioTarea(payload) {
    if (!payload?.taskId || guardandoTarea.value) return

    guardandoTarea.value = true
    try {
        await solicitar(`/mistareas/${encodeURIComponent(payload.taskId)}/cancelar-inicio`, {
            method: 'PUT'
        })
        await cargarTareas()
    } catch (error) {
        console.error('Error al cancelar el inicio:', error)
        alert(`No se ha podido restablecer la tarea: ${error.message}`)
    } finally {
        guardandoTarea.value = false
    }
}

// FINALIZAR: el backend calcula la duración y guarda el historial en una transacción.
async function finalizarTarea(payload) {
    if (!payload?.taskId || guardandoTarea.value) return

    guardandoTarea.value = true
    try {
        await solicitar(`/mistareas/${encodeURIComponent(payload.taskId)}/finalizar`, {
            method: 'PUT',
            body: JSON.stringify({
                notas: payload.notas || '',
                dificultad: payload.dificultad || 'normal'
            })
        })

        await Promise.all([cargarTareas(), cargarHistorial()])
    } catch (error) {
        console.error('Error al finalizar la tarea:', error)
        alert(`No se ha podido finalizar la tarea: ${error.message}`)
    } finally {
        guardandoTarea.value = false
    }
}

function volverAlCalendario() {
    pantallaActual.value = 'calendario'
}
</script>

<template>
    <div class="app-shell">
        <header class="site-header">
            <div class="site-header__inner">
                <div class="brand-lockup" aria-label="PlanificAppt">
                    <span class="brand-mark" aria-hidden="true">P</span>
                    <span class="brand-copy">
                        <strong>Planific<span>Appt</span></strong>
                        <small>Tu estudio, mejor organizado</small>
                    </span>
                </div>

                <nav class="workflow-nav" aria-label="Pasos de planificación">
                    <span
                        class="workflow-step"
                        :class="{
                            'is-current': pantallaActual === 'calendario',
                            'is-done': pantallaActual === 'formulario' || pantallaActual === 'seguimiento'
                        }"
                    >
                        <span class="workflow-step__number">01</span>
                        <span>Calendario</span>
                    </span>
                    <span class="workflow-connector" aria-hidden="true"></span>
                    <span
                        class="workflow-step"
                        :class="{
                            'is-current': pantallaActual === 'formulario',
                            'is-done': pantallaActual === 'seguimiento'
                        }"
                    >
                        <span class="workflow-step__number">02</span>
                        <span>Nueva actividad</span>
                    </span>
                    <span class="workflow-connector" aria-hidden="true"></span>
                    <span
                        class="workflow-step"
                        :class="{ 'is-current': pantallaActual === 'seguimiento' }"
                    >
                        <span class="workflow-step__number">03</span>
                        <span>Seguimiento</span>
                    </span>
                </nav>

                <div
                    class="sync-status"
                    :class="{
                        'sync-status--loading': cargando,
                        'sync-status--error': errorApi
                    }"
                    role="status"
                >
                    <span class="sync-status__dot" aria-hidden="true"></span>
                    <span>{{ errorApi ? 'Sin conexión' : cargando ? 'Sincronizando' : 'Datos compartidos' }}</span>
                </div>
            </div>
        </header>

        <main class="page-main">
            <section class="page-intro">
                <div>
                    <p class="page-eyebrow">
                        <span class="page-eyebrow__line" aria-hidden="true"></span>
                        {{ pantallaActual === 'calendario' ? 'PLANIFICACIÓN' : pantallaActual === 'formulario' ? 'NUEVA ACTIVIDAD' : 'SEGUIMIENTO DE TAREAS' }}
                    </p>
                    <h1>
                        {{ pantallaActual === 'calendario'
                            ? 'Organiza tu tiempo de estudio'
                            : pantallaActual === 'formulario'
                                ? 'Prepara tu próxima tarea'
                                : 'Consulta y registra el tiempo de tus tareas' }}
                    </h1>
                    <p class="page-intro__text">
                        {{ pantallaActual === 'calendario'
                            ? 'Planifica tus tareas, distribuye tu semana y ten tus objetivos a la vista.'
                            : pantallaActual === 'formulario'
                                ? 'Define qué necesitas hacer, a qué asignatura pertenece y cuándo quieres tenerla terminada.'
                                : 'Inicia una tarea cuando comiences y finalízala cuando esté terminada. Puedes volver al calendario y trabajar en otras actividades mientras tanto.' }}
                    </p>
                </div>
            </section>

            <div v-if="cargando" class="app-message" role="status">
                <span class="app-message__spinner" aria-hidden="true"></span>
                Cargando tus tareas y el historial compartido...
            </div>

            <div v-if="errorApi" class="app-message app-message--error" role="alert">
                <span>{{ errorApi }}</span>
                <button type="button" @click="cargarDatos">Reintentar</button>
            </div>

            <section class="page-content" aria-label="Contenido de PlanificAppt">
                <!-- PANTALLA 1: CALENDARIO -->
                <calendario
                    v-if="pantallaActual === 'calendario'"
                    :tasks="tasks"
                    @seleccionar-dia="abrirFormularioConFecha"
                    @seleccionar-tarea="abrirSeguimientoConTarea"
                    @eliminar-tarea="eliminarTarea"
                />

                <!-- PANTALLA 2: FORMULARIO DE TAREA -->
                <TaskForm
                    v-else-if="pantallaActual === 'formulario'"
                    :fecha-inicial="fechaSeleccionada"
                    @save="guardarYAbrirSeguimiento"
                    @cancel="volverAlCalendario"
                />

                <!-- PANTALLA 3: TIEMPO ESTIMADO -->
                <tiempoEstimado
                    v-else-if="pantallaActual === 'seguimiento'"
                    :tasks="tasks"
                    :tarea-inicial-id="tareaActivaId"
                    :historial="historialTareas"
                    :guardando="guardandoTarea"
                    @iniciar-tarea="iniciarTarea"
                    @finalizar-tarea="finalizarTarea"
                    @cancelar-inicio="cancelarInicioTarea"
                    @volver="volverAlCalendario"
                />
            </section>
        </main>

        <footer class="site-footer">
            <div class="site-footer__inner">
                <p><strong>PlanificAppt</strong><span class="footer-separator">·</span> Tu espacio para organizar el estudio</p>
                <p class="site-footer__motto">Planifica con calma. Avanza a tu ritmo.</p>
            </div>
        </footer>
    </div>
</template>
