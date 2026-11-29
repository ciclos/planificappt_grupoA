<script setup>
import { ref } from 'vue'
import calendario from './components/calendario.vue'
import TaskForm from './components/TaskForm.vue'
import tiempoEstimado from './components/tiempoEstimado.vue'

const pantallaActual = ref('calendario')

const tasks = ref([])
const fechaSeleccionada = ref('')
const tareaActivaId = ref(null)

// Abre el formulario al pulsar un día libre del calendario
function abrirFormularioConFecha(fechaISO) {
    fechaSeleccionada.value = fechaISO
    pantallaActual.value = 'formulario'
}

// Abre directamente el temporizador al pulsar una tarea ya guardada
function abrirTemporizadorConTarea(taskId) {
    tareaActivaId.value = taskId
    pantallaActual.value = 'temporizador'
}

function guardarYActivarTemporizador(taskData) {
    const nuevaTarea = {
        id: Date.now().toString(),
        title: taskData.title,
        description: taskData.description,
        dueDate: taskData.dueDate || fechaSeleccionada.value,
        module: taskData.module,
        priority: taskData.priority,
        tags: taskData.tags,
        ejercicios: Number(taskData.ejercicios) || 1,
        ejerciciosHechos: 0,
        tiempoAcumuladoSegundos: 0,
        horaProgramada: taskData.horaProgramada || 'Sesión actual',
        completed: false
    }

    tasks.value.unshift(nuevaTarea)
    tareaActivaId.value = nuevaTarea.id
    pantallaActual.value = 'temporizador'
}

function guardarProgresoParcial(datosSesion) {
    const tarea = tasks.value.find(t => t.id === datosSesion.taskId)
    if (tarea) {
        tarea.ejerciciosHechos = datosSesion.ejerciciosHechos
        tarea.tiempoAcumuladoSegundos += datosSesion.segundosSesion
        if (tarea.ejerciciosHechos >= tarea.ejercicios) {
            tarea.completed = true
        }
    }
}

function marcarCompletada(datosSesion) {
    const tarea = tasks.value.find(t => t.id === datosSesion.taskId)
    if (tarea) {
        tarea.ejerciciosHechos = datosSesion.ejerciciosHechos
        tarea.tiempoAcumuladoSegundos += datosSesion.segundosSesion
        tarea.completed = true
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
            <p v-if="pantallaActual === 'calendario'">Pulsa un día para crear tarea o pulsa una tarea guardada para continuar.</p>
            <p v-else-if="pantallaActual === 'formulario'">Configura la actividad para el día {{ fechaSeleccionada }}.</p>
            <p v-else>Mide el tiempo y guarda tu avance por bloques.</p>
        </header>

        <!-- PANTALLA 1: CALENDARIO -->
        <calendario
            v-if="pantallaActual === 'calendario'"
            :tasks="tasks"
            @seleccionar-dia="abrirFormularioConFecha"
            @seleccionar-tarea="abrirTemporizadorConTarea"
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
            @guardar-progreso="guardarProgresoParcial"
            @completar-tarea="marcarCompletada"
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
    margin-bottom: 8px;
}

.page-header p {
    color: #81778e;
    margin: 0;
}
</style>