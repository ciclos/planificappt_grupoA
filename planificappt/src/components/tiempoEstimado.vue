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
    },
    guardando: {
        type: Boolean,
        default: false
    }
})

// Eventos del ciclo de vida de una tarea; el almacenamiento lo gestiona App.vue.
const emit = defineEmits([
    'iniciar-tarea',
    'finalizar-tarea',
    'cancelar-inicio',
    'volver'
])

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
    return props.tasks.find(t => String(t.id) === String(tareaSeleccionadaId.value)) || props.tasks[0]
})

// Estado derivado directamente de los campos de la tarea (fecha_inicio / fecha_fin / completed)
const estadoTareaActual = computed(() => {
    if (!tareaActual.value) return 'pendiente'
    if (tareaActual.value.completed || tareaActual.value.fecha_fin) return 'completada'
    if (tareaActual.value.fecha_inicio) return 'en_curso'
    return 'pendiente'
})

watch(
    () => props.tareaInicialId,
    (nuevoId) => {
        if (nuevoId !== null) {
            tareaSeleccionadaId.value = nuevoId
        }
    }
)

// Ya NO bloquea el cambio de tarea en ningún momento
function cambiarTarea(nuevoId) {
    const siguiente = props.tasks.find(t => String(t.id) === String(nuevoId))
    tareaSeleccionadaId.value = siguiente ? siguiente.id : nuevoId
    notasSesion.value = ''
    dificultad.value = 'normal'
}

// Formatea fechas ISO o MySQL (YYYY-MM-DD HH:mm:ss) a texto legible
function formatearFechaHora(fechaRaw) {
    if (!fechaRaw) return '--/-- --:--'
    const d = new Date(fechaRaw)
    if (isNaN(d.getTime())) return String(fechaRaw)
    return d.toLocaleString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    })
}

// Formatea segundos totales a días, horas, minutos o segundos
function formatearDuracion(totalSeg) {
    if (!totalSeg || totalSeg <= 0) return '0s'
    if (totalSeg < 60) return `${totalSeg}s`

    const dias = Math.floor(totalSeg / 86400)
    const horas = Math.floor((totalSeg % 86400) / 3600)
    const min = Math.floor((totalSeg % 3600) / 60)

    const partes = []
    if (dias > 0) partes.push(`${dias}d`)
    if (horas > 0) partes.push(`${horas}h`)
    if (min > 0) partes.push(`${min}m`)

    return partes.join(' ') || '1m'
}

// La primera etiqueta de la tarea se utiliza como categoría para comparar tareas similares.
function obtenerTipoTarea(tarea) {
    if (!tarea) return null
    if (tarea.tipo) return tarea.tipo
    if (tarea.tag) return tarea.tag
    if (Array.isArray(tarea.tags) && tarea.tags.length > 0) return tarea.tags[0]
    return null
}

// El componente solicita la operación; App.vue la guarda en MySQL.
function iniciarTarea() {
    if (!tareaActual.value || estadoTareaActual.value !== 'pendiente' || props.guardando) return
    emit('iniciar-tarea', { taskId: tareaActual.value.id })
}

function cancelarInicio() {
    if (!tareaActual.value || estadoTareaActual.value !== 'en_curso' || props.guardando) return
    if (confirm('¿Deseas restablecer esta tarea a pendiente y borrar su fecha de inicio?')) {
        emit('cancelar-inicio', { taskId: tareaActual.value.id })
    }
}

const notasSesion = ref('')
const dificultad = ref('normal')
const mostrarModal = ref(false)
const ultimaTareaGuardada = ref(null)
const finalizacionPendiente = ref(false)

function finalizarTarea() {
    if (!tareaActual.value || estadoTareaActual.value !== 'en_curso' || props.guardando) return

    finalizacionPendiente.value = true
    emit('finalizar-tarea', {
        taskId: tareaActual.value.id,
        notas: notasSesion.value,
        dificultad: dificultad.value
    })
}

// El modal solo aparece cuando MySQL confirma la finalización y App.vue recarga la tarea.
watch(
    () => tareaActual.value?.fecha_fin,
    (fechaFin) => {
        if (!finalizacionPendiente.value || !fechaFin || !tareaActual.value) return

        const tarea = tareaActual.value
        const segundos = Number(tarea.tiempo_tardado_segundos) || 0
        ultimaTareaGuardada.value = {
            titulo: tarea.title,
            tramoFechas: `${formatearFechaHora(tarea.fecha_inicio)} → ${formatearFechaHora(fechaFin)}`,
            tiempoTotalSegundos: segundos,
            tiempoTotalFormateado: formatearDuracion(segundos)
        }
        mostrarModal.value = true
        finalizacionPendiente.value = false
        notasSesion.value = ''
        dificultad.value = 'normal'
    }
)

// Si la API falla, permite volver a intentarlo en lugar de dejar pendiente el modal.
watch(
    () => props.guardando,
    (estaGuardando, estabaGuardando) => {
        if (estabaGuardando && !estaGuardando && estadoTareaActual.value !== 'completada') {
            finalizacionPendiente.value = false
        }
    }
)

function cerrarModal() {
    mostrarModal.value = false
}

// Historial recibido desde App.vue
const historialTareas = computed(() => props.historial.filter(item => item.esCompleta !== false && item.fechaInicio && item.fechaFin))

// Aprendizaje por asignatura (y tipo de actividad si coincide)
const estimacionAsignatura = computed(() => {
    if (!tareaActual.value) return null
    const moduloActual = normalizarModulo(tareaActual.value.module)
    const tipoActual = obtenerTipoTarea(tareaActual.value)

    const deMismaAsignatura = historialTareas.value.filter(
        item => normalizarModulo(item.asignatura) === moduloActual && Number(item.tiempoTotalSegundos) > 0
    )

    if (deMismaAsignatura.length === 0) return null

    // Si hay tareas previas del mismo tipo dentro de la asignatura, priorizamos esas
    const deMismoTipo = tipoActual
        ? deMismaAsignatura.filter(item => item.tipo === tipoActual)
        : []

    const muestra = deMismoTipo.length > 0 ? deMismoTipo : deMismaAsignatura
    const totalSeg = muestra.reduce((acc, item) => acc + (Number(item.tiempoTotalSegundos) || 0), 0)
    const mediaSeg = Math.round(totalSeg / muestra.length)

    return {
        cantidadPrevias: muestra.length,
        esPorTipo: deMismoTipo.length > 0,
        tipoNombre: tipoActual,
        estimacionTexto: formatearDuracion(mediaSeg)
    }
})

// Resumen global para pestaña Métricas
const resumenMetricas = computed(() => {
    const enCursoCount = props.tasks.filter(t => t.fecha_inicio && !t.completed && !t.fecha_fin).length
    if (historialTareas.value.length === 0 && enCursoCount === 0) return null

    const segTotales = historialTareas.value.reduce((acc, item) => acc + (Number(item.tiempoTotalSegundos) || 0), 0)
    const mediaGlobalSeg = historialTareas.value.length > 0
        ? Math.round(segTotales / historialTareas.value.length)
        : 0

    return {
        totalCompletadas: historialTareas.value.length,
        enCurso: enCursoCount,
        tiempoTexto: formatearDuracion(segTotales),
        mediaGlobalTexto: formatearDuracion(mediaGlobalSeg)
    }
})

function formatearTramoHistorial(item) {
    if (item.fechaInicio && item.fechaFin) {
        return `${formatearFechaHora(item.fechaInicio)} → ${formatearFechaHora(item.fechaFin)}`
    }
    return item.tramoFechas || item.tramoHorario || '—'
}

function obtenerDatosAsignatura(nombreAsignatura) {
    const filtradas = historialTareas.value.filter(
        item => normalizarModulo(item.asignatura) === nombreAsignatura && item.tiempoTotalSegundos > 0
    )

    if (filtradas.length === 0) return { hechas: 0, mediaTexto: '' }

    const seg = filtradas.reduce((acc, item) => acc + (Number(item.tiempoTotalSegundos) || 0), 0)
    const mediaSeg = Math.round(seg / filtradas.length)

    return {
        hechas: filtradas.length,
        mediaTexto: formatearDuracion(mediaSeg)
    }
}
</script>

<template>
    <div class="calendar-task-window">
        <!-- CABECERA Y PESTAÑAS (Navegación siempre libre) -->
        <header class="window-header">
            <div class="header-left">
                <button class="btn-back-cal" @click="emit('volver')" :disabled="guardando">
                    ← Calendario
                </button>

                <div class="calendar-pill">
                    <span>Planificación</span>
                    <span class="live-dot" :class="{ active: estadoTareaActual === 'en_curso' }"></span>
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
                        Completadas ({{ historialTareas.length }})
                    </button>
                    <button class="tab-btn" :class="{ active: vistaActiva === 'estadisticas' }"
                        @click="vistaActiva = 'estadisticas'">
                        Métricas
                    </button>
                </div>
            </div>
        </header>

        <!-- VISTA PRINCIPAL: DETALLE Y CONTROL INICIO/FIN -->
        <section v-if="vistaActiva === 'sesion' && tareaActual" class="window-body">
            <!-- Selector de actividad libre (sin :disabled) -->
            <div class="task-selector-bar">
                <label class="selector-label">Tarea seleccionada (puedes cambiar de actividad o volver al calendario en cualquier momento):</label>
                <select :value="tareaActual.id" class="modern-select"
                    @change="cambiarTarea($event.target.value)" :disabled="guardando">
                    <option v-for="t in props.tasks" :key="t.id" :value="t.id">
                        {{ (t.completed || t.fecha_fin) ? '[COMPLETADA]' : t.fecha_inicio ? '[EN CURSO]' : '[PENDIENTE]' }}
                        {{ t.title }} ({{ normalizarModulo(t.module) }})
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
                            <span class="task-state-pill" :class="estadoTareaActual">
                                {{
                                    estadoTareaActual === 'completada'
                                        ? 'Completada'
                                        : estadoTareaActual === 'en_curso'
                                            ? 'En curso'
                                            : 'Pendiente'
                                }}
                            </span>
                        </div>
                    </div>

                    <h2 class="readonly-task-title">{{ tareaActual.title }}</h2>
                    <p class="task-description-hint">{{ tareaActual.description || 'Sin descripción adicional.' }}</p>
                </div>

                <div class="readonly-meta-strip">
                    <div v-if="obtenerTipoTarea(tareaActual)" class="meta-pill">
                        <span>Etiqueta:</span>
                        <strong>{{ obtenerTipoTarea(tareaActual) }}</strong>
                    </div>
                    <div class="meta-pill">
                        <span>Fecha prevista:</span>
                        <strong>{{ tareaActual.dueDate || 'Sin fecha' }}</strong>
                    </div>
                    <div v-if="estadoTareaActual === 'completada' && tareaActual.tiempo_tardado_segundos" class="meta-pill">
                        <span>Duración real:</span>
                        <strong>{{ formatearDuracion(tareaActual.tiempo_tardado_segundos) }}</strong>
                    </div>
                </div>

                <!-- Banner de aprendizaje histórico -->
                <div v-if="estimacionAsignatura" class="estimation-hint-banner">
                    <div>
                        <strong>Estimación según tu historial:</strong> Basado en
                        <strong>{{ estimacionAsignatura.cantidadPrevias }}</strong>
                        {{ estimacionAsignatura.esPorTipo ? `tareas de tipo "${estimacionAsignatura.tipoNombre}" en` : 'tareas anteriores de' }}
                        <em>{{ normalizarModulo(tareaActual.module) }}</em>, sueles tardar una media de
                        <strong>{{ estimacionAsignatura.estimacionTexto }}</strong> en completarlas.
                    </div>
                </div>
            </section>

            <!-- Control de Inicio y Fin (Sin reloj en vivo ni contador de ejercicios) -->
            <section class="timer-card" :class="{ 'timer-running': estadoTareaActual === 'en_curso' }">
                <div class="timer-top-status">
                    <span class="timer-sublabel">TIEMPO REGISTRADO ENTRE INICIO Y FIN</span>
                    <span v-if="estadoTareaActual === 'en_curso'" class="live-pace-badge">
                        Iniciada el {{ formatearFechaHora(tareaActual.fecha_inicio) }}
                    </span>
                </div>

                <div class="time-range-display">
                    <div class="time-box">
                        <span class="time-box-label">FECHA Y HORA DE INICIO</span>
                        <span class="time-box-value">{{ formatearFechaHora(tareaActual.fecha_inicio) }}</span>
                    </div>

                    <div class="time-arrow">→</div>

                    <div class="time-box">
                        <span class="time-box-label">FECHA Y HORA DE FIN</span>
                        <span class="time-box-value">
                            {{
                                estadoTareaActual === 'completada'
                                    ? formatearFechaHora(tareaActual.fecha_fin)
                                    : estadoTareaActual === 'en_curso'
                                        ? 'En curso...'
                                        : '--/-- --:--'
                            }}
                        </span>
                    </div>
                </div>

                <div class="timer-controls">
                    <button
                        v-if="estadoTareaActual === 'pendiente'"
                        class="control-btn btn-start"
                        @click="iniciarTarea"
                        :disabled="guardando"
                    >
                        <span>{{ guardando ? 'Guardando...' : 'Iniciar Tarea' }}</span>
                    </button>

                    <button
                        v-if="estadoTareaActual === 'en_curso'"
                        class="control-btn btn-finish"
                        @click="finalizarTarea"
                        :disabled="guardando"
                    >
                        <span>{{ guardando ? 'Guardando...' : 'Finalizar Tarea' }}</span>
                    </button>

                    <button
                        v-if="estadoTareaActual === 'en_curso'"
                        class="control-btn btn-reset"
                        @click="cancelarInicio"
                        :disabled="guardando"
                    >
                        <span>✖ Descartar inicio</span>
                    </button>

                    <button
                        v-if="estadoTareaActual === 'completada'"
                        class="control-btn btn-start"
                        disabled
                    >
                        <span>✓ Tarea completada</span>
                    </button>
                </div>
            </section>

            <!-- Observaciones opcionales al finalizar -->
            <section v-if="estadoTareaActual !== 'completada'" class="task-notes-section">
                <div class="notes-header">
                    <label class="notes-label">Observaciones sobre la tarea (opcional):</label>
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
                    placeholder="Añade algún comentario sobre la actividad (opcional)..."></textarea>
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

        <!-- HISTORIAL DE TAREAS COMPLETADAS -->
        <section v-else-if="vistaActiva === 'historial'" class="window-body">
            <div class="history-view-card">
                <div>
                    <h3 class="view-heading">Registro de Tareas Completadas</h3>
                    <p class="view-subheading">Tiempo transcurrido desde que marcaste el inicio hasta que finalizaste cada tarea.</p>
                </div>

                <div v-if="historialTareas.length === 0" class="empty-state">
                    <h4>Aún no has completado ninguna tarea</h4>
                    <p>Pulsa "Iniciar Tarea" cuando empieces una actividad y "Finalizar Tarea" cuando la termines.</p>
                    <button class="btn-primary-sm" @click="vistaActiva = 'sesion'">Ir a Tarea Actual</button>
                </div>

                <div v-else class="table-container">
                    <table class="modern-table">
                        <thead>
                            <tr>
                                <th>Actividad</th>
                                <th>Inicio → Fin</th>
                                <th>Tiempo Transcurrido</th>
                                <th>Dificultad</th>
                                <th>Notas</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="item in historialTareas" :key="item.id">
                                <td>
                                    <div class="table-task-cell">
                                        <strong>{{ item.titulo }}</strong>
                                        <span class="mini-subject-pill" :style="{
                                            backgroundColor: asignaturasInfo[normalizarModulo(item.asignatura)]?.bg || '#eef2ff',
                                            color: asignaturasInfo[normalizarModulo(item.asignatura)]?.color || '#4f46e5'
                                        }">
                                            {{ normalizarModulo(item.asignatura) }}
                                        </span>
                                    </div>
                                </td>
                                <td>{{ formatearTramoHistorial(item) }}</td>
                                <td><strong>{{ item.tiempoTotalFormateado }}</strong></td>
                                <td>
                                    <span class="diff-tag" :class="item.dificultad || 'normal'">
                                        {{ item.dificultad || 'normal' }}
                                    </span>
                                </td>
                                <td>{{ item.notas || '—' }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </section>

        <!-- MÉTRICAS Y APRENDIZAJE -->
        <section v-else-if="vistaActiva === 'estadisticas'" class="window-body">
            <div class="metrics-container">
                <h3 class="view-heading">Estimaciones y Tiempos por Asignatura</h3>
                <p class="view-subheading">PlanificAppt utiliza el tiempo transcurrido de tareas completadas para mejorar sus próximas estimaciones.</p>

                <div v-if="resumenMetricas" class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-content">
                            <span class="stat-value">{{ resumenMetricas.totalCompletadas }}</span>
                            <span class="stat-label">Tareas Completadas</span>
                        </div>
                    </div>

                    <div class="stat-card">
                        <div class="stat-content">
                            <span class="stat-value">{{ resumenMetricas.enCurso }}</span>
                            <span class="stat-label">En Curso Ahora</span>
                        </div>
                    </div>

                    <div class="stat-card highlight">
                        <div class="stat-content">
                            <span class="stat-value">{{ resumenMetricas.mediaGlobalTexto }}</span>
                            <span class="stat-label">Media Global / Tarea</span>
                        </div>
                    </div>
                </div>

                <div class="subject-breakdown-card">
                    <h4>Tiempo Medio Estimado por Asignatura</h4>
                    <div class="breakdown-list">
                        <div v-for="(info, nombreAsig) in asignaturasInfo" :key="nombreAsig" class="breakdown-row">
                            <div class="asig-info">
                                <span>{{ info.icon }}</span>
                                <span>{{ nombreAsig }}</span>
                            </div>
                            <div class="asig-metric">
                                <template v-if="obtenerDatosAsignatura(nombreAsig).hechas > 0">
                                    <span class="badge-count">{{ obtenerDatosAsignatura(nombreAsig).hechas }} completadas</span>
                                    <span class="badge-avg">Media: {{ obtenerDatosAsignatura(nombreAsig).mediaTexto }}</span>
                                </template>
                                <span v-else class="text-muted">Sin datos previos aún</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!-- MODAL DE TAREA FINALIZADA -->
        <div v-if="mostrarModal && ultimaTareaGuardada" class="modal-backdrop">
            <div class="completion-dialog">
                <div class="dialog-badge">TAREA COMPLETADA</div>
                <h2 class="dialog-title">{{ ultimaTareaGuardada.titulo }}</h2>
                <p class="dialog-subtitle">
                    Periodo registrado: <strong>{{ ultimaTareaGuardada.tramoFechas }}</strong>
                </p>

                <div class="results-grid">
                    <div class="result-tile full-width">
                        <span class="tile-label">TIEMPO TOTAL TRANSCURRIDO</span>
                        <span class="tile-val highlight-time">{{ ultimaTareaGuardada.tiempoTotalFormateado }}</span>
                    </div>
                </div>

                <div class="dialog-actions">
                    <button class="btn-secondary-modal" @click="cerrarModal">
                        Seguir aquí / Ver otra tarea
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

.task-state-pill.completada {
    background: #dcfce7;
    color: #16a34a;
}

.task-state-pill.en_curso {
    background: #dbeafe;
    color: #2563eb;
}

.task-state-pill.pendiente {
    background: #fef3c7;
    color: #d97706;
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
    border-color: #3b82f6;
    box-shadow: 0 0 25px rgba(59, 130, 246, 0.12);
}

.timer-top-status {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
}

.timer-sublabel {
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 1px;
    color: #64748b;
}

.live-pace-badge {
    background: #dbeafe;
    color: #1d4ed8;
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
    min-width: 200px;
}

.time-box-label {
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.8px;
    color: #64748b;
}

.time-box-value {
    font-family: monospace;
    font-size: 22px;
    font-weight: 700;
    color: #0f172a;
}

.time-arrow {
    font-size: 24px;
    font-weight: 700;
    color: #94a3b8;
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

.diff-tag {
    font-size: 10px;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: 4px;
    text-transform: capitalize;
}

.diff-tag.facil {
    background: #dcfce7;
    color: #16a34a;
}

.diff-tag.normal {
    background: #eef2ff;
    color: #4f46e5;
}

.diff-tag.dificil {
    background: #fef3c7;
    color: #d97706;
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

.results-grid {
    display: grid;
    grid-template-columns: 1fr;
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

.result-tile.full-width {
    background: #eef2ff;
}

.tile-label {
    font-size: 11px;
    font-weight: 800;
    color: #64748b;
}

.tile-val.highlight-time {
    font-family: monospace;
    font-size: 24px;
    font-weight: 700;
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