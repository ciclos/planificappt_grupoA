<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
    tasks: {
        type: Array,
        default: () => []
    },
    tareaInicialId: {
        type: [String, Number],
        default: null
    },
    historial: {
        type: Array,
        default: () => []
    }
})

const emit = defineEmits(['guardar-progreso', 'completar-tarea', 'registrar-sesion', 'volver'])

const asignaturasInfo = {
    'Desarrollo Web en Entorno Cliente': { icon: '⚡', color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.12)' },
    'Diseño de Interfaces Web': { icon: '🎨', color: '#7051a3', bg: 'rgba(112, 81, 163, 0.12)' },
    'Desarrollo Web en Entorno Servidor': { icon: '🖥️', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.12)' },
    'Despliegue de Aplicaciones Web': { icon: '🚀', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.12)' }
}

const moduloAliases = {
    DWEC: 'Desarrollo Web en Entorno Cliente',
    DIW: 'Diseño de Interfaces Web',
    DWES: 'Desarrollo Web en Entorno Servidor',
    DAW: 'Despliegue de Aplicaciones Web'
}

function normalizarModulo(nombre) {
    return moduloAliases[nombre] || nombre
}

const tareaSeleccionadaId = ref(props.tareaInicialId)
const vistaActiva = ref('sesion')

const tareaActual = computed(() => {
    if (props.tasks.length === 0) return null
    return props.tasks.find(t => t.id === tareaSeleccionadaId.value) || props.tasks[0]
})

// Al cambiar de actividad, cargamos los ejercicios que ya llevaba hechos esa tarea
const ejerciciosHechos = ref(tareaActual.value ? (tareaActual.value.ejerciciosHechos ?? 0) : 0)

watch(
    () => props.tareaInicialId,
    (nuevoId) => {
        if (!enCurso.value && nuevoId !== null) {
            tareaSeleccionadaId.value = nuevoId
        }
    }
)

watch(
    tareaActual,
    (nuevaTarea) => {
        if (!enCurso.value) {
            ejerciciosHechos.value = nuevaTarea ? (nuevaTarea.ejerciciosHechos ?? 0) : 0
        }
    }
)

function cambiarTarea(nuevoId) {
    if (enCurso.value) {
        alert('Pausa o guarda tu sesión actual antes de cambiar de actividad.')
        return
    }
    const siguiente = props.tasks.find(t => String(t.id) === String(nuevoId))
    tareaSeleccionadaId.value = siguiente ? siguiente.id : nuevoId
    ejerciciosHechos.value = siguiente ? (siguiente.ejerciciosHechos ?? 0) : 0
    notasSesion.value = ''
}

// SUBTAREA 2
const enCurso = ref(false)
const horaInicio = ref(null)
const horaInicioTexto = ref('')
const ejerciciosInicioSesion = ref(0) // Para saber cuántos hizo concretamente hoy

const porcentajeProgreso = computed(() => {
    if (!tareaActual.value || tareaActual.value.ejercicios <= 0) return 0
    return Math.min(100, Math.round(((ejerciciosHechos.value || 0) / tareaActual.value.ejercicios) * 100))
})

function formatearSegundos(totalSeg) {
    if (!totalSeg || totalSeg <= 0) return '0s'
    const min = Math.floor(totalSeg / 60)
    const seg = totalSeg % 60
    return min > 0 ? `${min}m ${seg}s` : `${seg}s`
}

function iniciarTarea() {
    if (!tareaActual.value || tareaActual.value.completed) return
    const ahora = new Date()
    const hechosActuales = tareaActual.value.ejerciciosHechos ?? 0
    horaInicio.value = ahora
    horaInicioTexto.value = ahora.toLocaleTimeString()
    // Partimos desde los ejercicios que ya tenía guardados de sesiones anteriores
    ejerciciosHechos.value = hechosActuales
    ejerciciosInicioSesion.value = hechosActuales
    enCurso.value = true
}

function cancelarSesion() {
    if (confirm('¿Deseas cancelar esta sesión? Se mantendrán los ejercicios guardados anteriormente.')) {
        enCurso.value = false
        horaInicio.value = null
        horaInicioTexto.value = ''
        ejerciciosHechos.value = tareaActual.value ? (tareaActual.value.ejerciciosHechos ?? 0) : 0
        notasSesion.value = ''
    }
}

function sumarEjercicio() {
    if (tareaActual.value && ejerciciosHechos.value < tareaActual.value.ejercicios) {
        ejerciciosHechos.value++
    }
}

function restarEjercicio() {
    // No dejamos bajar por debajo de los que ya estaban hechos antes de empezar hoy
    if (ejerciciosHechos.value > ejerciciosInicioSesion.value) {
        ejerciciosHechos.value--
    }
}

// SUBTAREA 3: Guardar sesión parcial (para seguir otro día) o finalizar
const notasSesion = ref('')
const dificultad = ref('normal')
const mostrarModal = ref(false)
const ultimaTareaGuardada = ref(null)

function guardarAvanceParcial() {
    if (!horaInicio.value || !tareaActual.value) return

    const horaFin = new Date()
    const horaFinTexto = horaFin.toLocaleTimeString()
    const inicioTexto = horaInicioTexto.value
    const segundosSesion = Math.max(1, Math.round((horaFin - horaInicio.value) / 1000))
    const hechosEnEstaSesion = Math.max(0, ejerciciosHechos.value - ejerciciosInicioSesion.value)

    // Si ya completó todos los ejercicios (ej: 20 de 20), finalizamos del todo
    const esCompleta = ejerciciosHechos.value >= tareaActual.value.ejercicios

    if (esCompleta) {
        emit('completar-tarea', {
            taskId: tareaActual.value.id,
            ejerciciosHechos: ejerciciosHechos.value,
            segundosSesion: segundosSesion
        })
    } else {
        emit('guardar-progreso', {
            taskId: tareaActual.value.id,
            ejerciciosHechos: ejerciciosHechos.value,
            segundosSesion: segundosSesion
        })
    }

    enCurso.value = false
    horaInicio.value = null
    horaInicioTexto.value = ''

    const mediaSeg = hechosEnEstaSesion > 0 ? (segundosSesion / hechosEnEstaSesion).toFixed(1) : null
    const mediaMin = mediaSeg !== null ? (Number(mediaSeg) / 60).toFixed(2) : null

    const registro = {
        id: Date.now(),
        tareaOriginalId: tareaActual.value.id,
        titulo: tareaActual.value.title,
        asignatura: normalizarModulo(tareaActual.value.module),
        ejerciciosSesion: hechosEnEstaSesion,
        progresoTotal: `${ejerciciosHechos.value}/${tareaActual.value.ejercicios}`,
        esCompleta: esCompleta,
        tramoHorario: `${inicioTexto || 'Sesión'} - ${horaFinTexto}`,
        tiempoTotalSegundos: segundosSesion,
        tiempoTotalFormateado: formatearSegundos(segundosSesion),
        mediaSeg: mediaSeg,
        mediaMin: mediaMin,
        notas: notasSesion.value,
        dificultad: dificultad.value
    }

    emit('registrar-sesion', registro)
    ultimaTareaGuardada.value = registro
    notasSesion.value = ''
    mostrarModal.value = true
}

function cerrarModal() {
    mostrarModal.value = false
}

// SUBTAREA 4
const historialTareas = computed(() => props.historial)

// SUBTAREA 5
const estimacionAsignatura = computed(() => {
    if (!tareaActual.value) return null
    const moduloActual = normalizarModulo(tareaActual.value.module)
    let totalSeg = 0
    let totalEjer = 0

    for (const item of historialTareas.value) {
        if (normalizarModulo(item.asignatura) === moduloActual && item.ejerciciosSesion > 0) {
            totalSeg += item.tiempoTotalSegundos
            totalEjer += item.ejerciciosSesion
        }
    }

    if (totalEjer === 0) return null

    const ejerciciosRestantes = Math.max(
        0,
        tareaActual.value.ejercicios - (tareaActual.value.ejerciciosHechos ?? 0)
    )
    const mediaSeg = Math.round(totalSeg / totalEjer)
    const estimacionMin = Math.round((mediaSeg * ejerciciosRestantes) / 60)

    return {
        mediaTexto: `${mediaSeg}s`,
        restantes: ejerciciosRestantes,
        estimacionMin: estimacionMin
    }
})

const resumenMetricas = computed(() => {
    if (historialTareas.value.length === 0) return null

    let segTotales = 0
    let ejerTotales = 0

    for (const item of historialTareas.value) {
        segTotales += item.tiempoTotalSegundos
        ejerTotales += item.ejerciciosSesion
    }

    const mediaGlobalMin = ejerTotales > 0 ? (segTotales / ejerTotales / 60).toFixed(1) : '0.0'

    return {
        totalSesiones: historialTareas.value.length,
        ejerciciosTotales: ejerTotales,
        tiempoTexto: formatearSegundos(segTotales),
        mediaGlobalMin: mediaGlobalMin
    }
})

function obtenerDatosAsignatura(nombreAsignatura) {
    let sesiones = 0
    let seg = 0
    let ejer = 0

    for (const item of historialTareas.value) {
        if (normalizarModulo(item.asignatura) === nombreAsignatura) {
            sesiones++
            seg += item.tiempoTotalSegundos
            ejer += item.ejerciciosSesion
        }
    }

    const mediaMin = ejer > 0 ? (seg / ejer / 60).toFixed(1) : 0
    return { sesiones, ejer, mediaMin }
}
</script>

<template>
    <div class="calendar-task-window">
        <!-- CABECERA Y PESTAÑAS -->
        <header class="window-header">
            <div class="header-left">
                <button class="btn-back-cal" :disabled="enCurso" @click="emit('volver')">
                    ← Calendario
                </button>

                <div class="calendar-pill">
                    <span>Temporizador</span>
                    <span class="live-dot" :class="{ active: enCurso }"></span>
                </div>

                <span v-if="tareaActual" class="scheduled-time-badge">
                    {{ tareaActual.dueDate }}
                </span>
            </div>

            <div class="header-actions">
                <div class="view-tabs">
                    <button class="tab-btn" :class="{ active: vistaActiva === 'sesion' }"
                        @click="vistaActiva = 'sesion'">
                        Tarea Actual
                    </button>
                    <button class="tab-btn" :class="{ active: vistaActiva === 'historial' }"
                        @click="vistaActiva = 'historial'">
                        Sesiones ({{ historialTareas.length }})
                    </button>
                    <button class="tab-btn" :class="{ active: vistaActiva === 'estadisticas' }"
                        @click="vistaActiva = 'estadisticas'">
                        Métricas
                    </button>
                </div>
            </div>
        </header>

        <section v-if="vistaActiva === 'sesion' && tareaActual" class="window-body">
            <!-- Selector de actividad -->
            <div class="task-selector-bar">
                <label class="selector-label">Actividad seleccionada (puedes cambiar entre tareas cuando quieras):</label>
                <select :value="tareaActual.id" class="modern-select" :disabled="enCurso"
                    @change="cambiarTarea($event.target.value)">
                    <option v-for="t in props.tasks" :key="t.id" :value="t.id">
                        {{ t.completed ? '[COMPLETADA]' : `[${t.ejerciciosHechos ?? 0}/${t.ejercicios} hechos]` }} {{ t.title }} ({{ normalizarModulo(t.module) }})
                    </option>
                </select>
            </div>

            <section class="task-info-card">
                <div class="task-info-main">
                    <div class="subject-row">
                        <div class="subject-badge" :style="{
                            backgroundColor: asignaturasInfo[normalizarModulo(tareaActual.module)]?.bg || '#eef2ff',
                            color: asignaturasInfo[normalizarModulo(tareaActual.module)]?.color || '#4f46e5'
                        }">
                            <span>{{ asignaturasInfo[normalizarModulo(tareaActual.module)]?.icon || '📚' }}</span>
                            <span>{{ normalizarModulo(tareaActual.module) }}</span>
                        </div>

                        <div class="badges-group">
                            <span class="task-state-pill" :class="tareaActual.completed ? 'done' : 'pending'">
                                {{ tareaActual.completed ? 'Completada (100%)' : `En progreso: ${tareaActual.ejerciciosHechos ?? 0} de ${tareaActual.ejercicios}` }}
                            </span>

                            <span class="status-indicator-badge" :class="{ running: enCurso }">
                                <span class="pulse-indicator"></span>
                                {{ enCurso ? 'Sesión activa' : 'En pausa' }}
                            </span>
                        </div>
                    </div>

                    <h2 class="readonly-task-title">{{ tareaActual.title }}</h2>
                    <p class="task-description-hint">{{ tareaActual.description || 'Sin descripción adicional.' }}</p>
                </div>

                <div class="readonly-meta-strip">
                    <div class="meta-pill">
                        <span>Progreso acumulado:</span>
                        <strong>{{ tareaActual.ejerciciosHechos ?? 0 }} / {{ tareaActual.ejercicios }} ejercicios</strong>
                    </div>
                    <div class="meta-pill">
                        <span>Tiempo acumulado total:</span>
                        <strong>{{ formatearSegundos(tareaActual.tiempoAcumuladoSegundos) }}</strong>
                    </div>
                </div>

                <div v-if="estimacionAsignatura && estimacionAsignatura.restantes > 0" class="estimation-hint-banner">
                    <div>
                        <strong>Estimación para terminar lo pendiente:</strong> Te quedan
                        <strong>{{ estimacionAsignatura.restantes }} ejercicios</strong>. A tu ritmo medio
                        ({{ estimacionAsignatura.mediaTexto }}/ej.), tardarás unos
                        <strong>~{{ estimacionAsignatura.estimacionMin }} minutos</strong>.
                    </div>
                </div>
            </section>

            <!-- Control de sesión -->
            <section class="timer-card" :class="{ 'timer-running': enCurso }">
                <div class="timer-top-status">
                    <span class="timer-sublabel">SESIÓN DE TRABAJO ACTUAL</span>
                    <span v-if="enCurso" class="live-pace-badge">
                        Iniciada a las {{ horaInicioTexto }}
                    </span>
                </div>

                <div class="time-range-display">
                    <div class="time-box">
                        <span class="time-box-label">HORA DE INICIO</span>
                        <span class="time-box-value">{{ horaInicioTexto || '--:--:--' }}</span>
                    </div>

                    <div class="time-arrow">→</div>

                    <div class="time-box">
                        <span class="time-box-label">ESTADO</span>
                        <span class="time-box-value">{{ enCurso ? 'Midiendo...' : 'Pausado' }}</span>
                    </div>
                </div>

                <div class="exercise-progress-box">
                    <div class="progress-info-row">
                        <span>Progreso total de la tarea:</span>
                        <span>
                            <strong>{{ ejerciciosHechos }}</strong> de <strong>{{ tareaActual.ejercicios }}</strong>
                            completados ({{ porcentajeProgreso }}%)
                        </span>
                    </div>

                    <div class="progress-track">
                        <div class="progress-fill" :style="{ width: porcentajeProgreso + '%' }"></div>
                    </div>

                    <div class="exercise-step-controls">
                        <button type="button" class="step-btn secondary"
                            :disabled="ejerciciosHechos <= ejerciciosInicioSesion || !enCurso"
                            @click="restarEjercicio">
                            Deshacer (-1)
                        </button>
                        <button type="button" class="step-btn primary"
                            :disabled="ejerciciosHechos >= tareaActual.ejercicios || !enCurso"
                            @click="sumarEjercicio">
                            +1 Ejercicio Hecho
                        </button>
                    </div>
                </div>

                <div class="timer-controls">
                    <button
                        v-if="!enCurso"
                        class="control-btn btn-start"
                        :disabled="tareaActual.completed"
                        @click="iniciarTarea"
                    >
                        <span>
                            {{ tareaActual.completed
                                ? '✓ Tarea ya completada'
                                : (tareaActual.ejerciciosHechos ?? 0) > 0
                                    ? `Continuar desde ejercicio ${(tareaActual.ejerciciosHechos ?? 0) + 1}`
                                    : 'Empezar Sesión' }}
                        </span>
                    </button>

                    <button v-if="enCurso" class="control-btn btn-finish" @click="guardarAvanceParcial">
                        <span>
                            {{ ejerciciosHechos >= tareaActual.ejercicios
                                ? 'Finalizar Tarea Completa'
                                : `Guardar Avance (${ejerciciosHechos}/${tareaActual.ejercicios}) y Pausar` }}
                        </span>
                    </button>

                    <button v-if="enCurso" class="control-btn btn-reset" @click="cancelarSesion">
                        <span>✖ Descartar sesión</span>
                    </button>
                </div>
            </section>

            <!-- Observaciones -->
            <section class="task-notes-section">
                <div class="notes-header">
                    <label class="notes-label">Notas de esta sesión (ej. "Hechos del 1 al 5"):</label>
                    <div class="difficulty-picker">
                        <span class="difficulty-caption">Dificultad:</span>
                        <button type="button" class="diff-pill" :class="{ active: dificultad === 'facil' }"
                            @click="dificultad = 'facil'">
                            Fácil
                        </button>
                        <button type="button" class="diff-pill" :class="{ active: dificultad === 'normal' }"
                            @click="dificultad = 'normal'">
                            Normal
                        </button>
                        <button type="button" class="diff-pill" :class="{ active: dificultad === 'dificil' }"
                            @click="dificultad = 'dificil'">
                            Exigente
                        </button>
                    </div>
                </div>
                <textarea v-model="notasSesion" rows="2" class="notes-textarea"
                    placeholder="Anota por qué ejercicio te quedas o qué queda pendiente para mañana..."></textarea>
            </section>
        </section>

        <!-- SIN TAREAS -->
        <section v-else-if="vistaActiva === 'sesion'" class="window-body">
            <div class="empty-state">
                <h4>No hay actividades disponibles</h4>
                <p>Selecciona un día en el calendario para crear una nueva actividad.</p>
                <button class="btn-primary-sm" @click="emit('volver')">Volver al Calendario</button>
            </div>
        </section>

        <!-- HISTORIAL DE SESIONES -->
        <section v-else-if="vistaActiva === 'historial'" class="window-body">
            <div class="history-view-card">
                <div>
                    <h3 class="view-heading">Registro de Sesiones Guardadas</h3>
                    <p class="view-subheading">Cada bloque guardado se acumula en el progreso de su tarea.</p>
                </div>

                <div v-if="historialTareas.length === 0" class="empty-state">
                    <h4>Aún no has guardado ninguna sesión</h4>
                    <p>Pulsa "Empezar Sesión", suma los ejercicios que hagas hoy y pulsa "Guardar Avance".</p>
                    <button class="btn-primary-sm" @click="vistaActiva = 'sesion'">Ir a Tarea Actual</button>
                </div>

                <div v-else class="table-container">
                    <table class="modern-table">
                        <thead>
                            <tr>
                                <th>Actividad</th>
                                <th>Hechos en sesión</th>
                                <th>Progreso Total</th>
                                <th>Tiempo Sesión</th>
                                <th>Media / Ejercicio</th>
                                <th>Notas</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="item in historialTareas" :key="item.id">
                                <td>
                                    <div class="table-task-cell">
                                        <strong>{{ item.titulo }}</strong>
                                        <span class="mini-subject-pill" :style="{
                                            backgroundColor: asignaturasInfo[item.asignatura]?.bg || '#eef2ff',
                                            color: asignaturasInfo[item.asignatura]?.color || '#4f46e5'
                                        }">
                                            {{ item.asignatura }}
                                        </span>
                                    </div>
                                </td>
                                <td><strong>+{{ item.ejerciciosSesion }}</strong></td>
                                <td>{{ item.progresoTotal }}</td>
                                <td>{{ item.tiempoTotalFormateado }}</td>
                                <td>{{ item.mediaMin !== null ? `${item.mediaMin} min (${item.mediaSeg}s)` : '—' }}</td>
                                <td>{{ item.notas || '—' }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </section>

        <!-- MÉTRICAS -->
        <section v-else-if="vistaActiva === 'estadisticas'" class="window-body">
            <div class="metrics-container">
                <h3 class="view-heading">Resumen de Tiempos y Estimaciones</h3>
                <p class="view-subheading">Datos acumulados a partir de todas tus sesiones.</p>

                <div v-if="resumenMetricas" class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-content">
                            <span class="stat-value">{{ resumenMetricas.tiempoTexto }}</span>
                            <span class="stat-label">Tiempo Total Invertido</span>
                        </div>
                    </div>

                    <div class="stat-card">
                        <div class="stat-content">
                            <span class="stat-value">{{ resumenMetricas.totalSesiones }}</span>
                            <span class="stat-label">Sesiones Realizadas</span>
                        </div>
                    </div>

                    <div class="stat-card">
                        <div class="stat-content">
                            <span class="stat-value">{{ resumenMetricas.ejerciciosTotales }}</span>
                            <span class="stat-label">Ejercicios Resueltos</span>
                        </div>
                    </div>

                    <div class="stat-card highlight">
                        <div class="stat-content">
                            <span class="stat-value">{{ resumenMetricas.mediaGlobalMin }} min</span>
                            <span class="stat-label">Media Global / Ejercicio</span>
                        </div>
                    </div>
                </div>

                <div class="subject-breakdown-card">
                    <h4>Ritmo Medio por Asignatura</h4>
                    <div class="breakdown-list">
                        <div v-for="(info, nombreAsig) in asignaturasInfo" :key="nombreAsig" class="breakdown-row">
                            <div class="asig-info">
                                <span>{{ info.icon }}</span>
                                <span>{{ nombreAsig }}</span>
                            </div>
                            <div class="asig-metric">
                                <template v-if="obtenerDatosAsignatura(nombreAsig).ejer > 0">
                                    <span class="badge-count">{{ obtenerDatosAsignatura(nombreAsig).ejer }} ejercicios</span>
                                    <span class="badge-avg">{{ obtenerDatosAsignatura(nombreAsig).mediaMin }} min / ej.</span>
                                </template>
                                <span v-else class="text-muted">Sin mediciones aún</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!-- MODAL DE SESIÓN GUARDADA -->
        <div v-if="mostrarModal && ultimaTareaGuardada" class="modal-backdrop">
            <div class="completion-dialog">
                <div class="dialog-badge" :class="{ parcial: !ultimaTareaGuardada.esCompleta }">
                    {{ ultimaTareaGuardada.esCompleta ? 'TAREA COMPLETADA AL 100%' : 'AVANCE PARCIAL GUARDADO' }}
                </div>
                <h2 class="dialog-title">{{ ultimaTareaGuardada.titulo }}</h2>
                <p class="dialog-subtitle">
                    Progreso actual acumulado: <strong>{{ ultimaTareaGuardada.progresoTotal }} ejercicios</strong>
                </p>

                <div class="results-grid">
                    <div class="result-tile">
                        <span class="tile-label">TIEMPO DE ESTA SESIÓN</span>
                        <span class="tile-val highlight-time">{{ ultimaTareaGuardada.tiempoTotalFormateado }}</span>
                    </div>

                    <div class="result-tile">
                        <span class="tile-label">EJERCICIOS HOY</span>
                        <span class="tile-val">+{{ ultimaTareaGuardada.ejerciciosSesion }} hechos</span>
                    </div>
                </div>

                <div class="dialog-actions">
                    <button class="btn-secondary-modal" @click="cerrarModal">
                        Seguir aquí / Cambiar actividad
                    </button>
                    <button class="btn-primary" @click="cerrarModal(); emit('volver')">
                        Volver al Calendario
                    </button>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.calendar-task-window {
    background: #ffffff;
    border-radius: 20px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08);
    border: 1px solid #e2e8f0;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    width: 100%;
    max-width: 900px;
    margin: 0 auto;
}

.window-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px 24px;
    background: #f8fafc;
    border-bottom: 1px solid #e2e8f0;
    gap: 16px;
    flex-wrap: wrap;
}

.header-left,
.header-actions,
.badges-group {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
}

.btn-back-cal {
    background: #eeeaf4;
    color: #51466a;
    border: none;
    padding: 7px 14px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
}

.btn-back-cal:disabled {
    opacity: 0.4;
    cursor: not-allowed;
}

.calendar-pill {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 14px;
    background: #eef2ff;
    color: #4f46e5;
    border: 1px solid #c7d2fe;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 700;
}

.live-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #94a3b8;
}

.live-dot.active {
    background: #10b981;
    box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.2);
}

.scheduled-time-badge {
    font-size: 13px;
    font-weight: 600;
    color: #475569;
}

.view-tabs {
    display: flex;
    background: #ffffff;
    padding: 4px;
    border-radius: 999px;
    border: 1px solid #e2e8f0;
}

.tab-btn {
    border: none;
    background: transparent;
    padding: 6px 12px;
    font-size: 13px;
    font-weight: 600;
    color: #475569;
    border-radius: 999px;
    cursor: pointer;
}

.tab-btn.active {
    background: #7051a3;
    color: #ffffff;
}

.window-body {
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.task-selector-bar {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.selector-label {
    font-size: 12px;
    font-weight: 700;
    text-transform: uppercase;
    color: #64748b;
}

.modern-select {
    width: 100%;
    padding: 10px 14px;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    font-size: 14px;
    font-weight: 600;
    color: #0f172a;
    cursor: pointer;
}

.task-info-card {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 16px;
    padding: 20px 24px;
    display: flex;
    flex-direction: column;
    gap: 14px;
}

.subject-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px;
}

.subject-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 12px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 700;
}

.task-state-pill {
    font-size: 12px;
    font-weight: 700;
    padding: 4px 10px;
    border-radius: 999px;
}

.task-state-pill.done {
    background: #dcfce7;
    color: #16a34a;
}

.task-state-pill.pending {
    background: #fef3c7;
    color: #d97706;
}

.status-indicator-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    font-weight: 600;
    color: #64748b;
    background: #ffffff;
    padding: 4px 10px;
    border-radius: 999px;
    border: 1px solid #e2e8f0;
}

.status-indicator-badge .pulse-indicator {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #94a3b8;
}

.status-indicator-badge.running {
    color: #10b981;
    border-color: #a7f3d0;
}

.status-indicator-badge.running .pulse-indicator {
    background: #10b981;
}

.readonly-task-title {
    font-size: 20px;
    font-weight: 700;
    color: #0f172a;
    margin: 4px 0;
}

.task-description-hint {
    font-size: 14px;
    color: #475569;
    margin: 0;
}

.readonly-meta-strip {
    display: flex;
    gap: 16px;
    flex-wrap: wrap;
    padding-top: 10px;
    border-top: 1px solid #e2e8f0;
}

.meta-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: #475569;
    background: #ffffff;
    padding: 6px 12px;
    border-radius: 10px;
    border: 1px solid #e2e8f0;
}

.estimation-hint-banner {
    display: flex;
    align-items: center;
    gap: 10px;
    background: #eef2ff;
    border: 1px dashed #c7d2fe;
    padding: 10px 16px;
    border-radius: 10px;
    font-size: 13px;
    color: #475569;
}

.timer-card {
    background: #ffffff;
    border: 2px solid #e2e8f0;
    border-radius: 16px;
    padding: 28px 24px;
    text-align: center;
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.timer-card.timer-running {
    border-color: #10b981;
    box-shadow: 0 0 25px rgba(16, 185, 129, 0.15);
}

.timer-top-status {
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.timer-sublabel {
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 1px;
    color: #64748b;
}

.live-pace-badge {
    background: #dcfce7;
    color: #16a34a;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 700;
}

.time-range-display {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
    flex-wrap: wrap;
}

.time-box {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 14px;
    padding: 16px 28px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 180px;
}

.time-box-label {
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.8px;
    color: #64748b;
}

.time-box-value {
    font-family: monospace;
    font-size: 24px;
    font-weight: 700;
    color: #0f172a;
}

.time-arrow {
    font-size: 24px;
    font-weight: 700;
    color: #94a3b8;
}

.exercise-progress-box {
    background: #f8fafc;
    border-radius: 12px;
    padding: 16px 20px;
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.progress-info-row {
    display: flex;
    justify-content: space-between;
    font-size: 13px;
    color: #475569;
}

.progress-track {
    height: 8px;
    background: #e2e8f0;
    border-radius: 999px;
    overflow: hidden;
}

.progress-fill {
    height: 100%;
    background: linear-gradient(90deg, #7051a3 0%, #10b981 100%);
    transition: width 0.3s ease;
}

.exercise-step-controls {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
}

.step-btn {
    padding: 8px 16px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 700;
    border: 1px solid transparent;
    cursor: pointer;
}

.step-btn.primary {
    background: #10b981;
    color: #ffffff;
}

.step-btn.secondary {
    background: #ffffff;
    border-color: #e2e8f0;
    color: #475569;
}

.step-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
}

.timer-controls {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 14px;
    flex-wrap: wrap;
}

.control-btn {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 14px 28px;
    border-radius: 999px;
    font-size: 15px;
    font-weight: 700;
    border: none;
    cursor: pointer;
}

.btn-start {
    background: #10b981;
    color: #ffffff;
}

.btn-start:disabled {
    background: #94a3b8;
    cursor: not-allowed;
    opacity: 0.8;
}

.btn-finish {
    background: #0f172a;
    color: #ffffff;
}

.btn-reset {
    background: #f1f5f9;
    color: #475569;
    border: 1px solid #e2e8f0;
    padding: 14px 20px;
}

.task-notes-section {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.notes-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
}

.notes-label {
    font-size: 13px;
    font-weight: 700;
    color: #475569;
}

.difficulty-picker {
    display: flex;
    align-items: center;
    gap: 6px;
}

.difficulty-caption {
    font-size: 12px;
    color: #64748b;
}

.diff-pill {
    border: 1px solid #e2e8f0;
    background: #ffffff;
    color: #475569;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
}

.diff-pill.active {
    background: #eef2ff;
    color: #4f46e5;
    border-color: #4f46e5;
}

.notes-textarea {
    width: 100%;
    box-sizing: border-box;
    padding: 12px 14px;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    font-size: 14px;
    color: #0f172a;
}

.history-view-card,
.metrics-container {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.view-heading {
    font-size: 18px;
    font-weight: 700;
    color: #0f172a;
    margin: 0;
}

.view-subheading {
    font-size: 13px;
    color: #475569;
    margin: 4px 0 0 0;
}

.empty-state {
    text-align: center;
    padding: 40px 20px;
    background: #f8fafc;
    border-radius: 16px;
    border: 1px dashed #e2e8f0;
    color: #0f172a;
}

.btn-primary-sm {
    margin-top: 12px;
    padding: 8px 18px;
    background: #7051a3;
    color: #fff;
    border: none;
    border-radius: 999px;
    font-weight: 600;
    cursor: pointer;
}

.table-container {
    overflow-x: auto;
    border-radius: 12px;
    border: 1px solid #e2e8f0;
}

.modern-table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
    font-size: 13px;
    color: #0f172a;
}

.modern-table th {
    background: #f8fafc;
    padding: 12px 16px;
    border-bottom: 1px solid #e2e8f0;
}

.modern-table td {
    padding: 12px 16px;
    border-bottom: 1px solid #e2e8f0;
}

.table-task-cell {
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.mini-subject-pill {
    font-size: 11px;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 999px;
    width: fit-content;
}

.stats-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 16px;
}

.stat-card {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 18px;
    display: flex;
    align-items: center;
    gap: 14px;
    color: #0f172a;
}

.stat-card.highlight {
    background: #eef2ff;
    border-color: #c7d2fe;
}

.stat-content {
    display: flex;
    flex-direction: column;
}

.stat-value {
    font-size: 22px;
    font-weight: 800;
}

.stat-label {
    font-size: 12px;
    color: #475569;
}

.subject-breakdown-card {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 20px;
    color: #0f172a;
}

.subject-breakdown-card h4 {
    margin: 0;
}

.breakdown-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 12px;
}

.breakdown-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
}

.asig-info,
.asig-metric {
    display: flex;
    align-items: center;
    gap: 8px;
}

.badge-count {
    font-size: 12px;
    background: #f1f5f9;
    padding: 2px 8px;
    border-radius: 999px;
}

.badge-avg {
    font-size: 13px;
    font-weight: 700;
    color: #7051a3;
}

.text-muted {
    color: #64748b;
    font-size: 13px;
}

.modal-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(15, 23, 42, 0.6);
    backdrop-filter: blur(6px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    z-index: 9999;
}

.completion-dialog {
    background: #ffffff;
    color: #0f172a;
    border: 1px solid #e2e8f0;
    border-radius: 20px;
    max-width: 540px;
    width: 100%;
    padding: 32px 28px;
    text-align: center;
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.dialog-badge {
    align-self: center;
    padding: 6px 16px;
    background: #dcfce7;
    color: #16a34a;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 800;
}

.dialog-badge.parcial {
    background: #fef3c7;
    color: #d97706;
}

.results-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
}

.result-tile {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 14px;
    display: flex;
    flex-direction: column;
}

.tile-label {
    font-size: 11px;
    font-weight: 800;
    color: #64748b;
}

.tile-val {
    font-size: 18px;
    font-weight: 700;
}

.tile-val.highlight-time {
    font-family: monospace;
    font-size: 24px;
    color: #10b981;
}

.dialog-actions {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
}

.dialog-actions button {
    flex: 1;
    padding: 12px 18px;
    border-radius: 999px;
    font-weight: 700;
    cursor: pointer;
    border: none;
}

.btn-primary {
    background: #7051a3;
    color: #fff;
}

.btn-secondary-modal {
    background: #eeeaf4;
    color: #51466a;
}
</style>