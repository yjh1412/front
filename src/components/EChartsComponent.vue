<!-- src/components/EChartsComponent.vue -->
<template>
    <div ref="chart" style="width: 100%; height: 400px;"></div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import * as echarts from 'echarts';

const chart = ref(null);
let myChart = null;

onMounted(() => {
    myChart = echarts.init(chart.value);
    const option = {
        title: {
            text: 'ECharts example'
        },
        tooltip: {},
        xAxis: {
            data: ['shirt', 'cardign', 'chiffon', 'pants', 'heels', 'socks']
        },
        yAxis: {},
        series: [
            {
                name: 'Sales',
                type: 'bar',
                data: [5, 20, 36, 10, 10, 20]
            },
            {
                name: 'Num',
                type: 'bar',
                data: [15, 40, 16, 30, 10, 10]
            }
        ]
    };
    myChart.setOption(option);
});

onUnmounted(() => {
    if (myChart) {
        myChart.dispose();
    }
});
</script>

<style scoped>
/* You can add some custom styles here */
</style>