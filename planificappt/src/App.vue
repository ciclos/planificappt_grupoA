<script setup>
import { ref, onMounted } from 'vue'
import calendario from './components/calendario.vue'
import TaskForm from './components/TaskForm.vue'
import tiempoEstimado from './components/tiempoEstimado.vue'

const API_URL = 'http://192.168.39.26:3000'

// Control de las pantallas
const pantallaActual = ref('calendario')

const tasks = ref([])
const fechaSeleccionada = ref('')
const tareaActivaId = ref(null)

// Cargar las tareas desde MySQL al abrir la aplicación
async function cargarTareas() {
    try {
        const respuesta = await fetch(`${API_URL}/mistareas`)

        if (!respuesta.ok) {
            throw new Error('Error al cargar las tareas')
        }

        const datos = await respuesta.json()

        tasks.value = datos.map(tarea => ({
            ...tarea,
            ejercicios: tarea.ejercicios ?? 1,
            horaProgramada: tarea.horaProgramada || 'Sesión actual'
        }))

    } catch (error) {
        console.error('Error al cargar las tareas:', error)
    }
}

onMounted(() => {
    cargarTareas()
})

// Paso 1 -> Paso 2: seleccionar un día
function abrirFormularioConFecha(fechaISO) {
    fechaSeleccionada.value = fechaISO
    pantallaActual.value = 'formulario'
}

// Paso 2 -> Paso 3: guardar la tarea y activar el temporizador
async function guardarYActivarTemporizador(taskData) {
    try {
        const etiquetas = Array.isArray(taskData.tags)
            ? taskData.tags
            : typeof taskData.tags === 'string'
                ? taskData.tags.split(',')
                : []

        const nuevaTarea = {
            title: taskData.title,
            description: taskData.description,
            dueDate: taskData.dueDate || fechaSeleccionada.value,
            module: taskData.module,
            priority: taskData.priority,
            tags: etiquetas,
            ejercicios: Number(taskData.ejercicios) || 1,
            horaProgramada: taskData.horaProgramada || 'Sesión actual',
            completed: false
        }

        // Enviar la tarea a la API
        const respuesta = await fetch(`${API_URL}/mistareas`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(nuevaTarea)
        })

        const resultado = await respuesta.json()

        if (!respuesta.ok) {
            throw new Error(resultado.error || 'No se pudo guardar la tarea')
        }

        // Utilizar el ID generado por MySQL
        nuevaTarea.id = resultado.id

        tasks.value.unshift(nuevaTarea)

        tareaActivaId.value = nuevaTarea.id
        pantallaActual.value = 'temporizador'

    } catch (error) {
        console.error('Error al guardar la tarea:', error)
        alert(error.message)
    }
}

// Marcar una tarea como completada en MySQL
async function marcarCompletada(taskId) {
    try {
        const respuesta = await fetch(`${API_URL}/mistareas/${taskId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                completed: true
            })
        })

        if (!respuesta.ok) {
            throw new Error('No se pudo actualizar la tarea')
        }

        const tarea = tasks.value.find(t => t.id === taskId)

        if (tarea) {
            tarea.completed = true
        }

    } catch (error) {
        console.error('Error al completar la tarea:', error)
        alert(error.message)
    }
}

async function eliminarTarea(taskId) {
    const tarea = tasks.value.find(t => String(t.id) === String(taskId))

    if (!window.confirm(`¿Quieres eliminar la tarea "${tarea?.title}"?`)) {
        return
    }

    try {
        const respuesta = await fetch(`${API_URL}/mistareas/${taskId}`, {
            method: 'DELETE'
        })

        const resultado = await respuesta.json()

        if (!respuesta.ok) {
            throw new Error(resultado.error || 'No se pudo eliminar la tarea')
        }

        tasks.value = tasks.value.filter(
            t => String(t.id) !== String(taskId)
        )

    } catch (error) {
        console.error('Error al eliminar:', error)
        alert(error.message)
    }
}

function volverAlCalendario() {
    pantallaActual.value = 'calendario'
}
</script>

<template>
    <main class="app-container">
        <header class="page-header">
            <h1>PlanificAppt</h1>

            <p v-if="pantallaActual === 'calendario'">
                Paso 1: Selecciona un día en el calendario para planificar.
            </p>

            <p v-else-if="pantallaActual === 'formulario'">
                Paso 2: Configura la actividad para el día {{ fechaSeleccionada }}.
            </p>

            <p v-else>
                Paso 3: Mide el tiempo de tu actividad.
            </p>
        </header>

        <!-- PANTALLA 1: CALENDARIO -->
        <calendario v-if="pantallaActual === 'calendario'" :tasks="tasks" @seleccionar-dia="abrirFormularioConFecha"
            @eliminar-tarea="eliminarTarea" />

        <!-- PANTALLA 2: FORMULARIO DE TAREA -->
        <TaskForm v-else-if="pantallaActual === 'formulario'" :fecha-inicial="fechaSeleccionada"
            @save="guardarYActivarTemporizador" @cancel="volverAlCalendario" />

        <!-- PANTALLA 3: TIEMPO ESTIMADO -->
        <tiempoEstimado v-else-if="pantallaActual === 'temporizador'" :tasks="tasks" :tarea-inicial-id="tareaActivaId"
            @completar-tarea="marcarCompletada" @volver="volverAlCalendario" />
    </main>
</template>

<style>
* {
    box-sizing: border-box;
}

body {
    margin: 0;
    background: #f5f2fa;
    font-family: Arial, sans-serif;
    color: #383044;
}

.app-container {
    min-height: 100vh;
    padding: 30px 20px;
    max-width: 960px;
    margin: 0 auto;
}

.page-header {
    text-align: center;
    margin-bottom: 28px;
}

.page-header h1 {
    color: #60458c;
    font-size: 32px;
    margin-bottom: 8px;
}

.page-header p {
    color: #81778e;
    margin: 0;
}
</style>
