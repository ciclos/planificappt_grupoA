
<script setup>
import { computed, ref } from 'vue'
import TaskForm from './components/TaskForm.vue'
import tiempoEstimado from './components/tiempoEstimado.vue'
import calendario from './components/calendario.vue'

const tasks = ref([])
const showForm = ref(true)

function addTask(taskData) {
    const newTask = {
        title: taskData.title,
        description: taskData.description,
        dueDate: taskData.dueDate,
        module: taskData.module,
        priority: taskData.priority,
        tags: taskData.tags,
        completed: false,
        id: Date.now().toString()
    }

    tasks.value.unshift(newTask)
    showForm.value = false
}

function deleteTask(taskId) {
    tasks.value = tasks.value.filter(task => task.id !== taskId)
}

const totalTasks = computed(() => tasks.value.length)

const pendingTasks = computed(() => {
    return tasks.value.filter(task => !task.completed).length
})
</script>

<template>
    <main class="app-container">
        <header class="page-header">
            <h1>PlanificAppt</h1>
            <p>Organiza tus tareas y planifica tu tiempo.</p>
        </header>

        <calendario />

        <TaskForm
            v-if="showForm"
            @save="addTask"
            @cancel="showForm = false"
        />

        <div v-if="!showForm" class="add-container">
            <button class="add-button" @click="showForm = true">
                + Añadir otra tarea
            </button>
        </div>

        <section class="task-section">
            <h2>Mis tareas</h2>

            <div v-if="tasks.length === 0" class="empty-message">
                <p>Todavía no tienes tareas.</p>
                <p>¡Añade tu primera tarea para empezar!</p>
            </div>

            <div v-else>
                <div class="counters">
                    <p>Total de tareas: <strong>{{ totalTasks }}</strong></p>
                    <p>Pendientes: <strong>{{ pendingTasks }}</strong></p>
                </div>

                <article
                    v-for="task in tasks"
                    :key="task.id"
                    class="task-card"
                >
                    <h3>{{ task.title }}</h3>

                    <p v-if="task.description">{{ task.description }}</p>
                    <p><strong>Módulo:</strong> {{ task.module }}</p>
                    <p><strong>Prioridad:</strong> {{ task.priority }}</p>
                    <p v-if="task.dueDate">
                        <strong>Fecha límite:</strong> {{ task.dueDate }}
                    </p>
                    <p v-if="task.tags.length > 0">
                        <strong>Etiquetas:</strong> {{ task.tags.join(', ') }}
                    </p>

                    <button class="delete-button"
                        @click="deleteTask(task.id)">
                        Eliminar tarea
                    </button>
                </article>
            </div>
        </section>

        <tiempoEstimado />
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
}

.page-header {
    text-align: center;
    margin-bottom: 30px;
}

.page-header h1 {
    color: #60458c;
    font-size: 32px;
    margin-bottom: 8px;
}

.page-header p {
    color: #81778e;
}

.task-section {
    max-width: 750px;
    margin: 35px auto;
}

.task-section h2 {
    color: #49366f;
    margin-bottom: 18px;
}

.empty-message {
    background: white;
    padding: 25px;
    border-radius: 12px;
    text-align: center;
    color: #81778e;
}

.counters {
    display: flex;
    gap: 15px;
    flex-wrap: wrap;
    margin-bottom: 18px;
}

.counters p {
    background: #e9e1f4;
    color: #59427e;
    padding: 12px 18px;
    border-radius: 9px;
    margin: 0;
}

.task-card {
    background: white;
    padding: 20px;
    margin-bottom: 15px;
    border-radius: 12px;
    box-shadow: 0 2px 8px rgba(50, 35, 80, 0.06);
    border-left: 4px solid #8969bb;
}

.task-card h3 {
    color: #60458c;
    margin-top: 0;
}

.task-card p {
    color: #665e70;
    line-height: 1.5;
}

.add-container {
    text-align: center;
    margin: 25px;
}

.add-button,
.delete-button {
    border: none;
    padding: 11px 18px;
    border-radius: 7px;
    cursor: pointer;
    font-size: 14px;
}

.add-button {
    background: #7051a3;
    color: white;
}

.add-button:hover {
    background: #5d408c;
}

.delete-button {
    background: #f8e9ec;
    color: #a63e52;
    margin-top: 8px;
}

.delete-button:hover {
    background: #f1d5dc;
}
</style>
