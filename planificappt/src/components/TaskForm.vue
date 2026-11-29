
<script setup>
import { ref } from 'vue'

const title = ref('')
const description = ref('')
const dueDate = ref('')
const module = ref('')
const priority = ref('media')
const tags = ref('')

const emit = defineEmits(['save', 'cancel'])

const titleError = ref('')

function validateForm() {
    if (title.value === '') {
        titleError.value = 'El título es obligatorio.'
        return false
    }

    if (title.value.length < 4) {
        titleError.value = 'El título debe contener al menos 4 caracteres.'
        return false
    }

    titleError.value = ''
    return true
}

function submitForm() {
    if (!validateForm()) {
        return
    }

    const newTask = {
        title: title.value,
        description: description.value,
        dueDate: dueDate.value,
        module: module.value,
        priority: priority.value,
        tags: tags.value.split(',')
    }

    emit('save', newTask)
}
</script>

<template>
    <form class="task-form" @submit.prevent="submitForm">
        <h2>Nueva tarea</h2>
        <p class="form-description">Rellena los datos de tu tarea.</p>

        <div class="form-grid">
            <div class="form-field">
                <label for="title">Título</label>
                <input type="text" id="title"
                    placeholder="Nombre de la tarea" v-model="title">
                <span v-if="titleError" class="error">{{ titleError }}</span>
            </div>

            <div class="form-field">
                <label for="module">Módulo</label>
                <input type="text" id="module"
                    placeholder="Ej. DWEC" v-model="module">
            </div>

            <div class="form-field full-width">
                <label for="description">Descripción</label>
                <textarea id="description"
                    placeholder="Describe la tarea..."
                    v-model="description"></textarea>
            </div>

            <div class="form-field">
                <label for="dueDate">Fecha límite</label>
                <input type="date" id="dueDate" v-model="dueDate">
            </div>

            <div class="form-field">
                <label for="priority">Prioridad</label>
                <select id="priority" v-model="priority">
                    <option value="baja">Baja</option>
                    <option value="media">Media</option>
                    <option value="alta">Alta</option>
                </select>
            </div>

            <div class="form-field full-width">
                <label for="tags">Etiquetas</label>
                <input type="text" id="tags"
                    placeholder="Práctica, Estudio..."
                    v-model="tags">
            </div>
        </div>

        <div class="form-buttons">
            <button type="submit" class="save-button">Guardar tarea</button>
            <button type="button" class="cancel-button"
                @click="emit('cancel')">Cancelar</button>
        </div>
    </form>
</template>

<style scoped>
.task-form {
    background: white;
    padding: 28px;
    border-radius: 14px;
    max-width: 650px;
    margin: 20px auto;
    box-shadow: 0 3px 12px rgba(50, 35, 80, 0.08);
}

.task-form h2 {
    color: #49366f;
    margin: 0 0 5px;
}

.form-description {
    color: #888;
    margin-bottom: 22px;
}

.form-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 18px;
}

.form-field {
    display: flex;
    flex-direction: column;
    gap: 7px;
}

.full-width {
    grid-column: 1 / -1;
}

.form-field label {
    color: #51466a;
    font-weight: 600;
}

.form-field input,
.form-field textarea,
.form-field select {
    padding: 11px;
    border: 1px solid #ded8e9;
    border-radius: 7px;
    font: inherit;
    width: 100%;
    box-sizing: border-box;
    background: white;
}

.form-field textarea {
    min-height: 85px;
    resize: vertical;
}

.form-field input:focus,
.form-field textarea:focus,
.form-field select:focus {
    outline: none;
    border-color: #8969bb;
}

.error {
    color: #c03950;
    font-size: 13px;
}

.form-buttons {
    display: flex;
    gap: 10px;
    margin-top: 24px;
}

.form-buttons button {
    padding: 11px 20px;
    border: none;
    border-radius: 7px;
    cursor: pointer;
    font-size: 14px;
}

.save-button {
    background: #7051a3;
    color: white;
}

.save-button:hover {
    background: #5d408c;
}

.cancel-button {
    background: #eeeaf4;
    color: #51466a;
}

@media (max-width: 550px) {
    .form-grid {
        grid-template-columns: 1fr;
    }

    .full-width {
        grid-column: auto;
    }
}
</style>
