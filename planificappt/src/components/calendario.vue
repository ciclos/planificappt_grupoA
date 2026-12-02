
<script setup>
import { ref } from 'vue'

const props = defineProps({
    tasks: {
        type: Array,
        default: () => []
    }
})

const emit = defineEmits(['seleccionar-dia', 'eliminar-tarea'])

let mesActual = new Date().getMonth()
let anioActual = new Date().getFullYear()
let diaHoy = new Date().getDate()

let diasSemana = [
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
    "Domingo"
]

let meses = [
    "Enero", "Febrero", "Marzo",
    "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre",
    "Octubre", "Noviembre", "Diciembre"
]

let diasTotales = new Date(anioActual, mesActual + 1, 0).getDate()

let primerDia = new Date(anioActual, mesActual, 1).getDay()
if (primerDia == 0) {
    primerDia = 7
}

const vista = ref('mes')

let diaSemana = new Date().getDay()
let inicioSemana = diaHoy - diaSemana + 1

if (diaSemana === 0) {
    inicioSemana = diaHoy - 6
}

let diasEstaSemana = []

for (let i = 0; i < 7; i++) {
    let fecha = new Date(anioActual, mesActual, inicioSemana + i).getDate()
    diasEstaSemana.push(fecha)
}

function obtenerFechaISO(numeroDia) {
    const mesFormateado = String(mesActual + 1).padStart(2, '0')
    const diaFormateado = String(numeroDia).padStart(2, '0')

    return `${anioActual}-${mesFormateado}-${diaFormateado}`
}

function tareasDelDia(numeroDia) {
    const fechaBuscada = obtenerFechaISO(numeroDia)

    return props.tasks.filter(t => t.dueDate === fechaBuscada)
}

function pulsarDia(numeroDia) {
    emit('seleccionar-dia', obtenerFechaISO(numeroDia))
}

function eliminarTarea(taskId) {
    emit('eliminar-tarea', taskId)
}
</script>

<template>
    <div class="calendario-card">

        <div class="calendario-header">
            <div>
                <h2>Calendario — {{ meses[mesActual] }} {{ anioActual }}</h2>
                <p class="ayuda-clic">
                    Haz clic en cualquier día para añadir una actividad
                </p>
            </div>

            <div class="vista-buttons">
                <button
                    :class="{ active: vista === 'mes' }"
                    @click="vista = 'mes'"
                >
                    Mes
                </button>

                <button
                    :class="{ active: vista === 'semana' }"
                    @click="vista = 'semana'"
                >
                    Semana
                </button>

                <button
                    :class="{ active: vista === 'dia' }"
                    @click="vista = 'dia'"
                >
                    Día
                </button>
            </div>
        </div>

        <!-- VISTA MES -->
        <div v-if="vista === 'mes'">

            <div class="dias-semana">
                <div v-for="dia in diasSemana" :key="dia">
                    <p>{{ dia }}</p>
                </div>
            </div>

            <div class="contenedor-dias">

                <div
                    v-for="num in primerDia - 1"
                    :key="'clave' + num"
                ></div>

                <div
                    class="dias"
                    v-for="numero in diasTotales"
                    :key="numero"
                    @click="pulsarDia(numero)"
                >
                    <span
                        class="numero-dia"
                        :class="diaHoy === numero ? 'dia-hoy' : ''"
                    >
                        {{ numero }}
                    </span>

                    <div class="lista-mini-tareas">

                        <div
                            v-for="tarea in tareasDelDia(numero)"
                            :key="tarea.id"
                            class="mini-tarea-fila"
                        >
                            <span
                                class="mini-tarea"
                                :class="{ completada: tarea.completed }"
                            >
                                {{ tarea.title }}
                            </span>

                            <button
                                class="boton-eliminar"
                                type="button"
                                title="Eliminar tarea"
                                @click.stop="eliminarTarea(tarea.id)"
                            >
                                ×
                            </button>
                        </div>

                    </div>
                </div>
            </div>
        </div>

        <!-- VISTA SEMANA -->
        <div v-if="vista === 'semana'">

            <h3>Esta semana</h3>

            <div class="dias-semana">
                <div v-for="dia in diasSemana" :key="dia">
                    <p>{{ dia }}</p>
                </div>
            </div>

            <div class="contenedor-dias">

                <div
                    class="dias dias-semana-alto"
                    v-for="dia in diasEstaSemana"
                    :key="dia"
                    @click="pulsarDia(dia)"
                >
                    <span
                        class="numero-dia"
                        :class="diaHoy === dia ? 'dia-hoy' : ''"
                    >
                        {{ dia }}
                    </span>

                    <div class="lista-mini-tareas">

                        <div
                            v-for="tarea in tareasDelDia(dia)"
                            :key="tarea.id"
                            class="mini-tarea-fila"
                        >
                            <span
                                class="mini-tarea"
                                :class="{ completada: tarea.completed }"
                            >
                                {{ tarea.title }}
                            </span>

                            <button
                                class="boton-eliminar"
                                type="button"
                                title="Eliminar tarea"
                                @click.stop="eliminarTarea(tarea.id)"
                            >
                                ×
                            </button>
                        </div>

                    </div>
                </div>
            </div>
        </div>

        <!-- VISTA DÍA -->
        <div v-if="vista === 'dia'">

            <h3>
                {{ diasSemana[diaSemana === 0 ? 6 : diaSemana - 1] }},
                {{ diaHoy }} de {{ meses[mesActual] }}
            </h3>

            <div class="dias dia-unico" @click="pulsarDia(diaHoy)">

                <p
                    v-if="tareasDelDia(diaHoy).length === 0"
                    class="sin-tareas"
                >
                    No hay tareas programadas para hoy.
                    Haz clic aquí para crear una.
                </p>

                <div v-else class="lista-mini-tareas">

                    <div
                        v-for="tarea in tareasDelDia(diaHoy)"
                        :key="tarea.id"
                        class="tarea-dia-detalle"
                        :class="{ completada: tarea.completed }"
                    >
                        <span>
                            <strong>{{ tarea.title }}</strong>
                            — {{ tarea.module }}
                        </span>

                        <button
                            class="boton-eliminar"
                            type="button"
                            title="Eliminar tarea"
                            @click.stop="eliminarTarea(tarea.id)"
                        >
                            ×
                        </button>
                    </div>

                </div>
            </div>
        </div>

    </div>
</template>

<style scoped>
.calendario-card {
    background: white;
    padding: 24px;
    border-radius: 16px;
    box-shadow: 0 3px 12px rgba(50, 35, 80, 0.08);
    max-width: 900px;
    margin: 0 auto;
}

.calendario-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 18px;
}

.calendario-header h2 {
    color: #49366f;
    margin: 0 0 4px 0;
}

.ayuda-clic {
    margin: 0;
    font-size: 13px;
    color: #81778e;
}

.vista-buttons {
    display: flex;
    gap: 8px;
}

.vista-buttons button {
    background: #eeeaf4;
    color: #51466a;
    border: none;
    padding: 8px 14px;
    border-radius: 8px;
    cursor: pointer;
    font-weight: 600;
}

.vista-buttons button.active {
    background: #7051a3;
    color: white;
}

.dias-semana {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    text-align: center;
    font-weight: bold;
    color: #60458c;
    font-size: 13px;
}

.contenedor-dias {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 6px;
}

.dias {
    border: 1px solid #e6e0f0;
    border-radius: 12px;
    min-height: 88px;
    padding: 8px;
    background: #fcfbfe;
    display: flex;
    flex-direction: column;
    gap: 4px;
    overflow: hidden;
    cursor: pointer;
    transition: border-color 0.2s, background-color 0.2s;
}

.dias:hover {
    border-color: #7051a3;
    background-color: #f3eefb;
}

.dias-semana-alto {
    min-height: 130px;
}

.dia-unico {
    min-height: 110px;
    padding: 16px;
}

.numero-dia {
    display: inline-block;
    width: 26px;
    height: 26px;
    line-height: 26px;
    text-align: center;
    font-weight: bold;
    font-size: 13px;
    border-radius: 50%;
}

.dia-hoy {
    background-color: #7051a3;
    color: white;
}

.lista-mini-tareas {
    display: flex;
    flex-direction: column;
    gap: 3px;
}

.mini-tarea-fila {
    display: flex;
    align-items: center;
    gap: 3px;
    min-width: 0;
}

.mini-tarea {
    flex: 1;
    min-width: 0;
    background: #e9e1f4;
    color: #49366f;
    font-size: 11px;
    padding: 2px 6px;
    border-radius: 5px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.mini-tarea.completada {
    background: #dcfce7;
    color: #166534;
    text-decoration: line-through;
}

.boton-eliminar {
    border: none;
    background: transparent;
    color: #8b7b9f;
    cursor: pointer;
    font-size: 16px;
    font-weight: bold;
    padding: 2px 5px;
    border-radius: 4px;
    flex-shrink: 0;
}

.boton-eliminar:hover {
    background: #fce7f3;
    color: #be123c;
}

.tarea-dia-detalle {
    background: #f5f2fa;
    border-left: 4px solid #7051a3;
    padding: 10px 14px;
    border-radius: 8px;
    font-size: 14px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
}

.tarea-dia-detalle.completada {
    border-left-color: #10b981;
    background: #f0fdf4;
}

.sin-tareas {
    color: #81778e;
    margin: 0;
}
</style>
