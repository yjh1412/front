<template>
    <div ref="chart" style="width: 100%; height: 1200px;"></div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue';
import { defineProps, defineEmits } from 'vue';
import * as echarts from 'echarts';

const props = defineProps({
    personList: Array,
    countList: Array,
    sumList: Array,
    typeList: Array,
    typeCountList: Array,
    typeData: Array // 数据结构：[{ person: 'Person1', type: 'Type1', value: 10 }, ...]
});

const emit = defineEmits(['buttonClick']);

const chart = ref(null);
let myChart = null;

const initializeChart = () => {
    if (myChart) {
        myChart.dispose();
    }
    myChart = echarts.init(chart.value);

    const option = {
        title: [
            {
                text: 'Bar Chart',
                left: 'center',
                top: '5%'
            },
            {
                text: 'Pie Chart',
                left: 'center',
                top: '38%'
            },
            {
                text: 'Sankey Diagram',
                left: 'center',
                top: '70%'
            }
        ],
        grid: [
            { left: '5%', right: '5%', top: '10%', height: '20%' }, // 配置柱状图网格
            { left: '5%', right: '5%', top: '40%', height: '20%' }, // 配置饼状图网格
            { left: '5%', right: '5%', top: '60%', height: '35%' }  // 配置桑基图网格
        ],
        tooltip: {
            trigger: 'axis'
        },
        xAxis: [
            {
                gridIndex: 0, // 使用第一个网格
                type: 'category', // 类目轴
                data: props.personList, // 类目数据
                axisLabel: {
                    interval: 0, // 强制显示所有标签
                    rotate: 45 // 标签旋转45度
                }
            }
        ],
        yAxis: [
            {
                gridIndex: 0, // 使用第一个网格
                type: 'value' // 数值轴
            }
        ],
        series: [
            {
                name: '数量',
                type: 'bar', // 柱状图
                xAxisIndex: 0, // 使用第一个网格
                yAxisIndex: 0, // 使用第一个网格
                data: props.countList,
                tooltip: {
                    trigger: 'axis'
                }
            },
            {
                name: '分值',
                type: 'bar', // 柱状图
                xAxisIndex: 0, // 使用第一个网格
                yAxisIndex: 0, // 使用第一个网格
                data: props.sumList,
                tooltip: {
                    trigger: 'axis'
                }
            },
            {
                name: 'type distribution',
                type: 'pie', // 饼图
                center: ['50%', '50%'], // 饼图位置
                radius: '30%', // 饼图半径
                data: props.typeList.map((type, index) => ({
                    name: type, // 类型名
                    value: props.typeCountList[index] // 对应的值
                })),
                tooltip: {
                    trigger: 'item'
                },
                label: {
                    formatter: '{b}: {d}%' // 标签显示名称和百分比
                }

            },
            {
                type: 'sankey', // 桑基图
                layout: 'none',
                top: '75%',
                data: [...props.personList, ...props.typeList].map(name => ({ name })),
                links: props.typeData.map(data => ({
                    source: data.admin,
                    target: data.type,
                    value: data.count
                })),
                emphasis: {
                    focus: 'adjacency'
                },
                lineStyle: {
                    color: 'gradient',
                    curveness: 0.5
                },
                tooltip: {
                    trigger: 'item'
                }
            }
        ]
    };

    myChart.setOption(option);
};

watch(
    () => [props.personList, props.countList, props.sumList, props.typeList, props.typeCountList, props.typeData],
    (newVal) => {
        if (newVal.every(arr => arr.length > 0)) {
            initializeChart();
        }
    }
);

onMounted(() => {
    if (props.personList.length && props.countList.length && props.sumList.length && props.typeList.length && props.typeCountList.length && props.typeData.length) {
        initializeChart();
    }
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
