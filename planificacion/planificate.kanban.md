<!-- This is a Kanban Board file created with MD Kanban extension -->
<!-- GitHub: https://github.com/jebakumarj/md-kanban -->
<!-- VS Code Extension: Search "MD Kanban" in the extension store (ID: jeddak.md-kanban) -->

# Planificate Board

## To Do

#### Registro de categorías de tags
<!-- id: task-1792406299909-16 -->
Como estudiante quiero crear y gestionar categorías mediante etiquetas para clasificar mis tareas según el módulo o tipo de actividad.
- [ ] Interfaz para la gestión y selección de etiquetas
- [ ] Creación de la tabla de etiquetas en la BDD
- [ ] Operaciones para guardar y asocial etiquetas a la tarea en la BDD
<!-- workload: easy -->

## In Progress

#### Estructura general de la aplicación
<!-- id: task-1792406288078-9 -->
Como estudiante quiero contar con una maquetación base común (cabecera, pie y menús) para navegar de forma cómoda e intuitiva por las distintas secciones de la aplicación.
- [x] Layout base con cabecera, pie y área principal
- [ ] Menú de navegación
- [x] Estilos globales base del diseño
- [ ] Mapa de navegación con excalidraw
<!-- priority: high -->
<!-- assignee: Mars -->

#### Restringir la creación de tareas en fechas anteriores al día actual
<!-- id: task-1796922767477-15 -->
Impedir que los usuarios puedan programar o añadir nuevas tareas en días pasados tanto desde la interfaz del calendario como desde la interfaz del formulario.
- [ ] Deshabilitar visualmente las celdas de días anteriores a hoy
- [ ] Bloquear el evento de clic en días pasados para impedir abrir el formulario de creación
- [ ] Añadir el atributo dinámico :min con la fecha actual al input type date
- [ ] Agregar validación previa al envío
<!-- assignee: Elena -->

## Done

#### Registro de tarea
<!-- id: task-1792405643479-0 -->
Como estudiante quiero que el sistema me estime las tareas para saber cuánto tiempo voy a tardar en hacerlas y poder organizarme mejor.
- [x] Interfaz del formulario para registro de tareas
- [x] Creación del mock de almacenamiento
- [x] Conectar formulario con la persistencia
- [x] Validación de datos del formulario
- [x] Integración visual de la nueva tarea
<!-- priority: high -->
<!-- workload: hard -->
<!-- assignee: Mars -->

#### Visualización del calendario
<!-- id: task-1792406364350-39 -->
Como estudiante quiero visualizar mis tareas distribuidas temporalmente en un calendario para gestionar mi tiempo diario y semanal de un vistazo.
- [x] Implementar la estructura e interfaz del calendario mensual
- [ ] Implementar el cálculo y distribución de los días del mes
- [x] Implementar el cambio entre las vistas mensual, semanal y diaria
- [ ] Implementar el cálculo de los días correspondientes a la semana actual
- [x] Implementar la visualización de la fecha en la vista diaria
<!-- priority: high -->
<!-- workload: hard -->
<!-- assignee: Elena -->

#### Estimación de las tareas
<!-- id: task-1792406309837-26 -->
Como estudiante quiero que el sistema me sugiera o calcule el tiempo estimado de realización de una tarea según mi experiencia previa o la de mis compañeros para planificarme de forma realista.
- [x] Estrucutra de Datos (formulario + mostrar datos)
- [x] Logica del cronometro (Inicio de tarea + fin de tarea)
- [x] Calculo de la media estimada por ejercicio
- [ ] Exportar los datos a documento json de forma temporal
<!-- priority: high -->
<!-- workload: hard -->
<!-- assignee: Paloma -->
