<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
    tasks: {
        type: Array,
        default: () => []
    }
})

const emit = defineEmits(['seleccionar-dia', 'eliminar-tarea', 'seleccionar-tarea'])

const hoy = new Date()
const anioHoy = hoy.getFullYear()
const mesHoy = hoy.getMonth()
const diaHoy = hoy.getDate()
const inicioHoy = new Date(anioHoy, mesHoy, diaHoy)

const vista = ref('mes')
const fechaReferencia = ref(new Date(anioHoy, mesHoy, diaHoy))

const diasSemana = [
    'Lunes',
    'Martes',
    'Miércoles',
    'Jueves',
    'Viernes',
    'Sábado',
    'Domingo'
]

const meses = [
    'Enero', 'Febrero', 'Marzo',
    'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre',
    'Octubre', 'Noviembre', 'Diciembre'
]

const anioVisualizado = computed(() => fechaReferencia.value.getFullYear())
const mesVisualizado = computed(() => fechaReferencia.value.getMonth())

const diasTotales = computed(() =>
    new Date(anioVisualizado.value, mesVisualizado.value + 1, 0).getDate()
)

const primerDia = computed(() => {
    const d = new Date(anioVisualizado.value, mesVisualizado.value, 1).getDay()
    return d === 0 ? 7 : d
})

const diasEstaSemana = computed(() => {
    const base = fechaReferencia.value
    const diaSemana = base.getDay()
    const offsetLunes = diaSemana === 0 ? -6 : 1 - diaSemana
    const resultado = []
    for (let i = 0; i < 7; i++) {
        resultado.push(
            new Date(base.getFullYear(), base.getMonth(), base.getDate() + offsetLunes + i)
        )
    }
    return resultado
})

const tituloDiaActual = computed(() => {
    const base = fechaReferencia.value
    const diaSemana = base.getDay()
    const nombreDia = diasSemana[diaSemana === 0 ? 6 : diaSemana - 1]
    return `${nombreDia}, ${base.getDate()} de ${meses[base.getMonth()]} ${base.getFullYear()}`
})

function cambiarPeriodo(delta) {
    const base = fechaReferencia.value
    if (vista.value === 'mes') {
        fechaReferencia.value = new Date(base.getFullYear(), base.getMonth() + delta, 1)
    } else if (vista.value === 'semana') {
        fechaReferencia.value = new Date(base.getFullYear(), base.getMonth(), base.getDate() + delta * 7)
    } else {
        fechaReferencia.value = new Date(base.getFullYear(), base.getMonth(), base.getDate() + delta)
    }
}

function irHoy() {
    const ahora = new Date()
    fechaReferencia.value = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())
}

function obtenerFechaISO(fechaODia) {
    const fecha = fechaODia instanceof Date
        ? fechaODia
        : new Date(anioVisualizado.value, mesVisualizado.value, fechaODia)

    const anio = fecha.getFullYear()
    const mesFormateado = String(fecha.getMonth() + 1).padStart(2, '0')
    const diaFormateado = String(fecha.getDate()).padStart(2, '0')

    return `${anio}-${mesFormateado}-${diaFormateado}`
}

function esHoy(fechaODia) {
    const fecha = fechaODia instanceof Date
        ? fechaODia
        : new Date(anioVisualizado.value, mesVisualizado.value, fechaODia)
    return (
        fecha.getDate() === diaHoy &&
        fecha.getMonth() === mesHoy &&
        fecha.getFullYear() === anioHoy
    )
}

function esDiaPasado(fechaODia){
    const fecha = fechaODia instanceof Date ? new Date(fechaODia.getFullYear(), fechaODia.getMonth(), fechaODia.getDate()) : new Date(anioVisualizado.value, mesVisualizado.value, fechaODia);

    return fecha < inicioHoy;
}

function tareasDelDia(fechaODia) {
    const fechaBuscada = obtenerFechaISO(fechaODia)
    return props.tasks.filter(t => t.dueDate === fechaBuscada)
}

function pulsarDia(fechaODia) {
    if(!esDiaPasado(fechaODia)){
        emit('seleccionar-dia', obtenerFechaISO(fechaODia))
    }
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
                <h2>Calendario — {{ meses[mesVisualizado] }} {{ anioVisualizado }}</h2>
                <p class="ayuda-clic">Haz clic en cualquier día para añadir una actividad o en una tarea para abrirla</p>
            </div>

            <div class="controles-derecha">
                <div class="nav-buttons">
                    <button type="button" title="Anterior" @click="cambiarPeriodo(-1)">‹</button>
                    <button type="button" @click="irHoy">Hoy</button>
                    <button type="button" title="Siguiente" @click="cambiarPeriodo(1)">›</button>
                </div>

                <div class="vista-buttons">
                    <button
                        type="button"
                        :class="{ active: vista === 'mes' }"
                        @click="vista = 'mes'"
                    >
                        Mes
                    </button>

                    <button
                        type="button"
                        :class="{ active: vista === 'semana' }"
                        @click="vista = 'semana'"
                    >
                        Semana
                    </button>

                    <button
                        type="button"
                        :class="{ active: vista === 'dia' }"
                        @click="vista = 'dia'"
                    >
                        Día
                    </button>
                </div>
            </div>
        </div>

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
                    :class="{'dia-pasado': esDiaPasado(numero)}"
                    v-for="numero in diasTotales"
                    :key="numero"
                    @click="pulsarDia(numero)"
                >
                    <span
                        class="numero-dia"
                        :class="{ 'dia-hoy': esHoy(numero) }"
                    >
                        {{ numero }}
                    </span>

                    <div class="lista-mini-tareas">
                        <div
                            v-for="tarea in tareasDelDia(numero)"
                            :key="tarea.id"
                            class="mini-tarea-row"
                        >
                            <div
                                class="mini-tarea"
                                :class="{ completada: tarea.completed, 'en-curso': tarea.fecha_inicio && !tarea.completed && !tarea.fecha_fin }"
                                :title="tarea.title"
                                @click.stop="pulsarTarea(tarea.id)"
                            >
                                {{ tarea.title }}
                            </div>
                            <button
                                type="button"
                                class="btn-eliminar-mini"
                                title="Eliminar tarea"
                                aria-label="Eliminar tarea"
                                @click.stop="eliminarTarea(tarea.id)"
                            >
                                ×
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div v-if="vista === 'semana'">
            <h3>Semana del {{ diasEstaSemana[0].getDate() }} de {{ meses[diasEstaSemana[0].getMonth()] }}</h3>

            <div class="dias-semana">
                <div v-for="dia in diasSemana" :key="dia">
                    <p>{{ dia }}</p>
                </div>
            </div>

            <div class="contenedor-dias">
                <div
                    class="dias dias-semana-alto"
                    :class="{'dia-pasado': esDiaPasado(fecha)}"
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
                        <div
                            v-for="tarea in tareasDelDia(fecha)"
                            :key="tarea.id"
                            class="mini-tarea-row"
                        >
                            <div
                                class="mini-tarea"
                                :class="{ completada: tarea.completed, 'en-curso': tarea.fecha_inicio && !tarea.completed && !tarea.fecha_fin }"
                                :title="tarea.title"
                                @click.stop="pulsarTarea(tarea.id)"
                            >
                                {{ tarea.title }}
                            </div>
                            <button
                                type="button"
                                class="btn-eliminar-mini"
                                title="Eliminar tarea"
                                aria-label="Eliminar tarea"
                                @click.stop="eliminarTarea(tarea.id)"
                            >
                                ×
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div v-if="vista === 'dia'">
            <h3>{{ tituloDiaActual }}</h3>

            <div 
            :class="{'dia-pasado': esDiaPasado(fechaReferencia)}"
            class="dias dia-unico" 
            @click="pulsarDia(fechaReferencia)">
                <p
                    v-if="tareasDelDia(fechaReferencia).length === 0"
                    class="sin-tareas"
                >
                    No hay tareas programadas para este día.
                    Haz clic aquí para crear una.
                </p>

                <div v-else class="lista-mini-tareas">
                    <div
                        v-for="tarea in tareasDelDia(fechaReferencia)"
                        :key="tarea.id"
                        class="tarea-dia-detalle"
                        :class="{ completada: tarea.completed, 'en-curso': tarea.fecha_inicio && !tarea.completed && !tarea.fecha_fin }"
                        @click.stop="pulsarTarea(tarea.id)"
                    >
                        <span>
                            <strong>{{ tarea.title }}</strong>
                            <template v-if="tarea.module"> — {{ tarea.module }}</template>
                        </span>
                        <button
                            type="button"
                            class="btn-eliminar-detalle"
                            title="Eliminar tarea"
                            aria-label="Eliminar tarea"
                            @click.stop="eliminarTarea(tarea.id)"
                        >
                            Eliminar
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

.controles-derecha {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
}

.nav-buttons,
.vista-buttons {
    display: flex;
    gap: 6px;
}

.nav-buttons button,
.vista-buttons button {
    background: #eeeaf4;
    color: #51466a;
    border: none;
    padding: 8px 14px;
    border-radius: 8px;
    cursor: pointer;
    font-weight: 600;
}

.nav-buttons button:hover,
.vista-buttons button:hover {
    background: #e1d9ee;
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

.dias.dia-pasado{
    background-color: #f3f1f6;
    border-color: #ebe7f2;
    opacity: 0.6;
    cursor: default;
}

.dias.dia-pasado:hover{
    border-color: #ebe7f2;
    background-color: #f3f1f6;
}

.dias.dia-pasado .numero-dia{
    color: #9e96aa;
}

.dias.dia-pasado .mini-tarea,
.dias.dia-pasado .tarea-dia-detalle{
    cursor: pointer;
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
    gap: 4px;
}

.mini-tarea-row {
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

.mini-tarea.en-curso {
    background: #fff7ed;
    color: #9a3412;
    box-shadow: inset 3px 0 0 #f59e0b;
}

.btn-eliminar-mini {
    border: none;
    background: transparent;
    color: #81778e;
    font-size: 14px;
    line-height: 1;
    padding: 2px 4px;
    border-radius: 4px;
    cursor: pointer;
    flex-shrink: 0;
}

.btn-eliminar-mini:hover {
    background: #fee2e2;
    color: #b91c1c;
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

.tarea-dia-detalle.en-curso {
    border-left-color: #f59e0b;
    background: #fff7ed;
}

.btn-eliminar-detalle {
    border: none;
    background: #fee2e2;
    color: #b91c1c;
    font-size: 12px;
    font-weight: 600;
    padding: 5px 10px;
    border-radius: 6px;
    cursor: pointer;
    flex-shrink: 0;
}

.btn-eliminar-detalle:hover {
    background: #fecaca;
}

.sin-tareas {
    color: #81778e;
    margin: 0;
}
</style>
