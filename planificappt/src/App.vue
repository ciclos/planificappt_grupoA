<script setup>
import { ref, watch } from 'vue'
import calendario from './components/calendario.vue'
import TaskForm from './components/TaskForm.vue'
import tiempoEstimado from './components/tiempoEstimado.vue'

const TASKS_STORAGE_KEY = 'planificappt_tasks'
const HISTORY_STORAGE_KEY = 'planificappt_historial'

function cargarDesdeStorage(key, fallback) {
    try {
        const raw = localStorage.getItem(key)
        if (!raw) return fallback
        const parsed = JSON.parse(raw)
        return Array.isArray(parsed) ? parsed : fallback
    } catch {
        return fallback
    }
}

function normalizarTarea(tarea) {
    const ejercicios = Math.max(1, Number(tarea.ejercicios) || 1)
    const ejerciciosHechos = Math.min(
        ejercicios,
        Math.max(0, Number(tarea.ejerciciosHechos) || 0)
    )
    const completed = Boolean(tarea.completed) || ejerciciosHechos >= ejercicios

    return {
        ...tarea,
        ejercicios,
        ejerciciosHechos,
        tiempoAcumuladoSegundos: Math.max(0, Number(tarea.tiempoAcumuladoSegundos) || 0),
        horaProgramada: tarea.horaProgramada || 'Sesión actual',
        tags: Array.isArray(tarea.tags) ? tarea.tags : [],
        completed
    }
}

// Controla qué pantalla se ve: 'calendario' -> 'formulario' -> 'temporizador'
const pantallaActual = ref('calendario')

const tasks = ref(cargarDesdeStorage(TASKS_STORAGE_KEY, []).map(normalizarTarea))
const historialTareas = ref(cargarDesdeStorage(HISTORY_STORAGE_KEY, []))
const fechaSeleccionada = ref('')
const tareaActivaId = ref(null)

watch(
    tasks,
    (nuevasTareas) => {
        try {
            localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(nuevasTareas))
        } catch {
            // Ignorar errores de almacenamiento (p. ej. modo privado sin cuota)
        }
    },
    { deep: true }
)

watch(
    historialTareas,
    (nuevoHistorial) => {
        try {
            localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(nuevoHistorial))
        } catch {
            // Ignorar errores de almacenamiento
        }
    },
    { deep: true }
)

// Paso 1 -> Paso 2: El usuario pulsa un día en el calendario
function abrirFormularioConFecha(fechaISO) {
    fechaSeleccionada.value = fechaISO
    pantallaActual.value = 'formulario'
}

// Abrir una tarea existente desde el calendario en el temporizador
function abrirTemporizadorConTarea(taskId) {
    tareaActivaId.value = taskId
    pantallaActual.value = 'temporizador'
}

function eliminarTarea(taskId) {
    tasks.value = tasks.value.filter(t => t.id !== taskId)
    if (tareaActivaId.value === taskId) {
        tareaActivaId.value = tasks.value[0]?.id ?? null
    }
}

// Paso 2 -> Paso 3: El usuario guarda la tarea en TaskForm
function guardarYActivarTemporizador(taskData) {
    const ejerciciosTotales = Math.max(1, Number(taskData.ejercicios) || 1)
    const nuevaTarea = {
        id: Date.now().toString(),
        title: taskData.title,
        description: taskData.description,
        dueDate: taskData.dueDate || fechaSeleccionada.value,
        module: taskData.module,
        priority: taskData.priority,
        tags: taskData.tags || [],
        ejercicios: ejerciciosTotales,
        ejerciciosHechos: 0,
        tiempoAcumuladoSegundos: 0,
        horaProgramada: taskData.horaProgramada || 'Sesión actual',
        completed: false
    }

    tasks.value.unshift(nuevaTarea)
    tareaActivaId.value = nuevaTarea.id
    pantallaActual.value = 'temporizador'
}

function guardarProgresoTarea(payload) {
    const taskId = typeof payload === 'object' && payload !== null ? payload.taskId : payload
    const tarea = tasks.value.find(t => t.id === taskId)
    if (!tarea) return

    if (typeof payload === 'object' && payload !== null) {
        if (typeof payload.ejerciciosHechos === 'number') {
            tarea.ejerciciosHechos = Math.min(tarea.ejercicios, Math.max(0, payload.ejerciciosHechos))
        }
        if (typeof payload.segundosSesion === 'number') {
            tarea.tiempoAcumuladoSegundos = (tarea.tiempoAcumuladoSegundos || 0) + Math.max(0, payload.segundosSesion)
        }
    }
}

function marcarCompletada(payload) {
    const taskId = typeof payload === 'object' && payload !== null ? payload.taskId : payload
    const tarea = tasks.value.find(t => t.id === taskId)
    if (!tarea) return

    if (typeof payload === 'object' && payload !== null) {
        if (typeof payload.ejerciciosHechos === 'number') {
            tarea.ejerciciosHechos = Math.min(tarea.ejercicios, Math.max(0, payload.ejerciciosHechos))
        } else {
            tarea.ejerciciosHechos = tarea.ejercicios
        }
        if (typeof payload.segundosSesion === 'number') {
            tarea.tiempoAcumuladoSegundos = (tarea.tiempoAcumuladoSegundos || 0) + Math.max(0, payload.segundosSesion)
        }
    } else {
        tarea.ejerciciosHechos = tarea.ejercicios
    }

    tarea.completed = true
}

function registrarSesion(registro) {
    if (registro) {
        historialTareas.value.unshift(registro)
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
            <p v-if="pantallaActual === 'calendario'">Paso 1: Selecciona un día en el calendario para planificar.</p>
            <p v-else-if="pantallaActual === 'formulario'">Paso 2: Configura la actividad para el día {{ fechaSeleccionada }}.</p>
            <p v-else>Paso 3: Mide el tiempo de tu actividad.</p>
        </header>

        <!-- PANTALLA 1: CALENDARIO -->
        <calendario
            v-if="pantallaActual === 'calendario'"
            :tasks="tasks"
            @seleccionar-dia="abrirFormularioConFecha"
            @seleccionar-tarea="abrirTemporizadorConTarea"
            @eliminar-tarea="eliminarTarea"
        />

        <!-- PANTALLA 2: FORMULARIO DE TAREA -->
        <TaskForm
            v-else-if="pantallaActual === 'formulario'"
            :fecha-inicial="fechaSeleccionada"
            @save="guardarYActivarTemporizador"
            @cancel="volverAlCalendario"
        />

        <!-- PANTALLA 3: TIEMPO ESTIMADO -->
        <tiempoEstimado
            v-else-if="pantallaActual === 'temporizador'"
            :tasks="tasks"
            :tarea-inicial-id="tareaActivaId"
            :historial="historialTareas"
            @guardar-progreso="guardarProgresoTarea"
            @completar-tarea="marcarCompletada"
            @registrar-sesion="registrarSesion"
            @volver="volverAlCalendario"
        />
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
    margin: 0 0 8px 0;
}

.page-header p {
    color: #81778e;
    margin: 0;
}
</style>
