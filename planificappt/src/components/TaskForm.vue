<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
    fechaInicial: {
        type: String,
        default: ''
    }
})

const title = ref('')
const description = ref('')
const dueDate = ref(props.fechaInicial)
const module = ref('DWEC')
const priority = ref('media')
const ejercicios = ref(1)
const horaProgramada = ref('')
const tags = ref('')

const emit = defineEmits(['save', 'cancel'])

const titleError = ref('')
const dueDateError = ref('')
const ejerciciosError = ref('')

watch(
    () => props.fechaInicial,
    (nuevaFecha) => {
        if (nuevaFecha) {
            dueDate.value = nuevaFecha
        }
    }
)

function validateForm() {
    let valido = true

    if (title.value.trim() === '') {
        titleError.value = 'El título es obligatorio.'
        valido = false
    } else if (title.value.trim().length < 4) {
        titleError.value = 'El título debe contener al menos 4 caracteres.'
        valido = false
    } else {
        titleError.value = ''
    }

    if (!dueDate.value) {
        dueDateError.value = 'La fecha es obligatoria.'
        valido = false
    } else {
        dueDateError.value = ''
    }

    const numEjercicios = Number(ejercicios.value)
    if (!Number.isInteger(numEjercicios) || numEjercicios < 1 || numEjercicios > 50) {
        ejerciciosError.value = 'Introduce un número entero entre 1 y 50.'
        valido = false
    } else {
        ejerciciosError.value = ''
    }

    return valido
}

function submitForm() {
    if (!validateForm()) return

    const listaEtiquetas = tags.value
        .split(',')
        .map(tag => tag.trim())
        .filter(tag => tag !== '')

    const newTask = {
        title: title.value.trim(),
        description: description.value.trim(),
        dueDate: dueDate.value,
        module: module.value,
        priority: priority.value,
        ejercicios: Number(ejercicios.value),
        horaProgramada: horaProgramada.value.trim() || 'Sesión actual',
        tags: listaEtiquetas
    }

    emit('save', newTask)
}
</script>

<template>
    <form class="task-form" @submit.prevent="submitForm">
        <h2>Nueva actividad</h2>
        <p class="form-description">Define la tarea que vas a realizar para pasar al cronómetro.</p>

        <div class="form-grid">
            <div class="form-field">
                <label for="title">Título</label>
                <input
                    id="title"
                    v-model="title"
                    type="text"
                    placeholder="Nombre de la tarea"
                >
                <span v-if="titleError" class="error">{{ titleError }}</span>
            </div>

            <div class="form-field">
                <label for="module">Módulo</label>
                <select id="module" v-model="module">
                    <option value="DWEC">Desarrollo Web en Entorno Cliente</option>
                    <option value="DIW">Diseño de Interfaces Web</option>
                    <option value="DWES">Desarrollo Web en Entorno Servidor</option>
                    <option value="DAW">Despliegue de Aplicaciones Web</option>
                </select>
            </div>

            <div class="form-field full-width">
                <label for="description">Descripción</label>
                <textarea
                    id="description"
                    v-model="description"
                    placeholder="Describe la tarea..."
                ></textarea>
            </div>

            <div class="form-field">
                <label for="dueDate">Fecha seleccionada</label>
                <input id="dueDate" v-model="dueDate" type="date">
                <span v-if="dueDateError" class="error">{{ dueDateError }}</span>
            </div>

            <div class="form-field">
                <label for="ejercicios">Nº de ejercicios</label>
                <input
                    id="ejercicios"
                    v-model.number="ejercicios"
                    type="number"
                    min="1"
                    max="50"
                >
                <span v-if="ejerciciosError" class="error">{{ ejerciciosError }}</span>
            </div>

            <div class="form-field">
                <label for="horaProgramada">Franja horaria</label>
                <input
                    id="horaProgramada"
                    v-model="horaProgramada"
                    type="text"
                    placeholder="Ej. 17:00 - 18:30"
                >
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
                <input
                    id="tags"
                    v-model="tags"
                    type="text"
                    placeholder="Práctica, Estudio..."
                >
            </div>
        </div>

        <div class="form-buttons">
            <button type="submit" class="save-button">Guardar y empezar tarea →</button>
            <button type="button" class="cancel-button" @click="emit('cancel')">
                ← Volver al calendario
            </button>
        </div>
    </form>
</template>

<style scoped>
.task-form {
    background: white;
    padding: 28px;
    border-radius: 14px;
    max-width: 700px;
    margin: 0 auto;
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
    flex-wrap: wrap;
}

.form-buttons button {
    padding: 11px 20px;
    border: none;
    border-radius: 7px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 600;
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
