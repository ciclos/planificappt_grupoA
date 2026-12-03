<script setup>
import { ref } from 'vue'

const props = defineProps({
    tasks: {
        type: Array,
        default: () => []
    }
})

// 1. Unificado en un único defineEmits
const emit = defineEmits(['seleccionar-dia', 'eliminar-tarea', 'seleccionar-tarea'])

// 2. Inicialización de las variables de fecha actuales
const hoy = new Date()
const anioActual = hoy.getFullYear()
const mesActual = hoy.getMonth()
const diaHoy = hoy.getDate()

const diasSemana = [
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
    "Domingo"
]

const meses = [
    "Enero", "Febrero", "Marzo",
    "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre",
    "Octubre", "Noviembre", "Diciembre"
]

const diasTotales = new Date(anioActual, mesActual + 1, 0).getDate()

let primerDia = new Date(anioActual, mesActual, 1).getDay()
if (primerDia === 0) {
    primerDia = 7
}

const vista = ref('mes')

const diaSemana = hoy.getDay()
let inicioSemana = diaHoy - diaSemana + 1
if (diaSemana === 0) {
    inicioSemana = diaHoy - 6
}

// 4. Guardamos objetos Date completos para evitar errores cuando la semana cambia de mes/año
const diasEstaSemana = []
for (let i = 0; i < 7; i++) {
    diasEstaSemana.push(new Date(anioActual, mesActual, inicioSemana + i))
}

// Acepta tanto un número de día del mes actual como un objeto Date completo
function obtenerFechaISO(fechaODia) {
    const fecha = fechaODia instanceof Date
        ? fechaODia
        : new Date(anioActual, mesActual, fechaODia)

    const anio = fecha.getFullYear()
    const mesFormateado = String(fecha.getMonth() + 1).padStart(2, '0')
    const diaFormateado = String(fecha.getDate()).padStart(2, '0')

    return `${anio}-${mesFormateado}-${diaFormateado}`
}

function esHoy(fecha) {
    return (
        fecha.getDate() === diaHoy &&
        fecha.getMonth() === mesActual &&
        fecha.getFullYear() === anioActual
    )
}

function tareasDelDia(fechaODia) {
    const fechaBuscada = obtenerFechaISO(fechaODia)
    return props.tasks.filter(t => t.dueDate === fechaBuscada)
}

function pulsarDia(fechaODia) {
    emit('seleccionar-dia', obtenerFechaISO(fechaODia))
}

function eliminarTarea(taskId) {
    emit('eliminar-tarea', taskId)
}

function pulsarTarea(taskId) {
    emit('seleccionar-tarea', taskId)
}
</script>

<template>
    <div class="calendario-card">

        <div class="calendario-header">
            <div>
                <h2>Calendario — {{ meses[mesActual] }} {{ anioActual }}</h2>
                <p class="ayuda-clic">Haz clic en cualquier día para añadir una actividad</p>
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
                        :class="{ 'dia-hoy': diaHoy === numero }"
                    >
                        {{ numero }}
                    </span>

                    <div class="lista-mini-tareas">
                        <!-- 3. Corregido cierre </div> en lugar de </span> -->
                        <div
                            v-for="tarea in tareasDelDia(numero)"
                            :key="tarea.id"
                            class="mini-tarea"
                            :class="{ completada: tarea.completed }"
                            @click.stop="pulsarTarea(tarea.id)"
                        >
                            {{ tarea.title }}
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
                    v-for="fecha in diasEstaSemana"
                    :key="fecha.toISOString()"
                    @click="pulsarDia(fecha)"
                >
                    <span
                        class="numero-dia"
                        :class="{ 'dia-hoy': esHoy(fecha) }"
                    >
                        {{ fecha.getDate() }}
                    </span>

                    <div class="lista-mini-tareas">
                        <!-- 3. Corregido cierre </div> en lugar de </span> -->
                        <div
                            v-for="tarea in tareasDelDia(fecha)"
                            :key="tarea.id"
                            class="mini-tarea"
                            :class="{ completada: tarea.completed }"
                            @click.stop="pulsarTarea(tarea.id)"
                        >
                            {{ tarea.title }}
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
                        @click.stop="pulsarTarea(tarea.id)"
                    >
                        <span>
                            <strong>{{ tarea.title }}</strong>
                            <template v-if="tarea.module"> — {{ tarea.module }}</template>
                        </span>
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

.mini-tarea {
    flex: 1;
    min-width: 0;
    background: #e9e1f4;
    color: #49366f;
    font-size: 11px;
    padding: 3px 6px;
    border-radius: 5px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-weight: 600;
}

.mini-tarea:hover {
    background: #7051a3;
    color: white;
}

.mini-tarea.completada {
    background: #dcfce7;
    color: #166534;
    text-decoration: line-through;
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

.tarea-dia-detalle:hover {
    background: #e9e1f4;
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