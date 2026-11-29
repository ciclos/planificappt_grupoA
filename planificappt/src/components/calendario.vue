<script setup>
import { ref } from 'vue';


let mesActual = new Date().getMonth();
let anioActual = new Date().getFullYear();
let diaHoy = new Date().getDate();
let diasSemana = [
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
    "Domingo"
];

let meses = [
    "Enero", "Febrero", "Marzo",
    "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre",
    "Octubre", "Noviembre", "Diciembre"
];

let diasTotales = new Date(anioActual, mesActual + 1, 0).getDate();

let primerDia = new Date(anioActual, mesActual, 1).getDay();
if (primerDia == 0) {
    primerDia = 7;
}

const vista = ref('mes');

let diaSemana = new Date().getDay();
let inicioSemana = diaHoy - diaSemana +1;
if(diaSemana === 0){
    inicioSemana = diaHoy -6;
}

let diasEstaSemana = [];
for(let i = 0; i < 7; i++){
    let fecha = new Date(anioActual, mesActual, inicioSemana+i).getDate();
    diasEstaSemana.push(fecha);
}
</script>

<template>
    <div>
        <h1>Calendario</h1>
        <button @click="vista = 'mes'">Mes</button>
        <button @click="vista = 'semana'">Semana</button>
        <button @click="vista = 'dia'">Día</button>
        <div v-if="vista === 'mes'">
            <h2> {{ meses[mesActual] }} </h2>
            <div class="dias-semana">
                <div v-for="dia in diasSemana" :key="dia">
                    <p>{{ dia }}</p>
                </div>
            </div>
            <div class="contenedor-dias">
                <div v-for="num in primerDia - 1" :key="'clave' + num"></div>
                <div class="dias" v-for="numero in diasTotales" :key="numero">
                    <p :class="diaHoy === numero ? 'dia-hoy' : ''">{{ numero }}</p>
                </div>
            </div>
        </div>
        <div v-if="vista === 'semana'">
            <h2>Esta semana</h2>
            <div class="dias-semana">
                <div v-for="dia in diasSemana" :key="dia">
                    <p>{{ dia }}</p>
                </div>
                <div class="dias" v-for="dia in diasEstaSemana" :key="dia">
                    <p :class="diaHoy === dia ? 'dia-hoy' : ''">{{ dia }}</p>
                </div>
            </div>
        </div>
        <div v-if="vista === 'dia'">
            <h2>{{ diasSemana[diaSemana === 0 ? 6 : diaSemana-1] }}</h2>
            <div class="dias">
                <p>{{ diaHoy }}</p>
            </div>
        </div>
    </div>
</template>

<style scoped>
.dias-semana {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    text-align: center;
}

.dias {
    border: 1px solid #333;
    border-radius: 20px;
    height: 78px;
    padding: 10px;
}

.contenedor-dias {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
}

.dia-hoy {
    border-radius: 10px;
    background-color: blueviolet;
}
</style>