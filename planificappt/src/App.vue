<script setup>
import { computed, ref } from 'vue'
import TaskForm from './components/TaskForm.vue'
import TiempoEstimado from './components/tiempoEstimado.vue'
import {
  getTasks, saveTasks
} from './services/taskStorage.js'

//recuperar las tareas guardadas
const tasks = ref(getTasks())

const showForm = ref(true);

function addTask(taskData){
  console.log("app.vue ha recibido ", taskData);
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

  tasks.value.unshift(newTask);

  showForm.value = false;
}

function deleteTask(taskId){
  tasks.value = tasks.value.filter(task => task.id !== taskId);
}

const totalTasks = computed(() => {
  return tasks.value.length;
});

const pendingTasks = computed(() => {
  return tasks.value.filter(task => !task.completed).length
});




</script>

<template>
  <TaskForm v-if="showForm" @save="addTask" @cancel="showForm = false"></TaskForm>
  <div v-if="!showForm">
    <button @click="showForm = true">Añadir otra tarea</button>
  </div>

  <section>
    <h2>Mis tareas</h2>
    <div v-if="tasks.length === 0">
      <p>Todavía no tienes tareas.</p>
    </div>

    <div v-else>
      <p>Total tareas: {{ totalTasks }}</p>
      <p>Tareas pendientes: {{ pendingTasks }}</p>
      <article v-for="task in tasks" :key="task.id">
        <h3>{{ task.title }}</h3>
        <p>{{ task.description }}</p>
        <p>Módulo: {{ task.module }}</p>
        <p>Prioridad: {{ task.priority }}</p>
        <p>Etiquetas: {{ task.tags }}</p>
        <button @click="deleteTask(task.id)">Eliminar tarea</button>
      </article>
    </div>
  </section>




  <tiempo-estimado />
</template>
