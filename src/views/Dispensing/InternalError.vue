<script setup>
import { ref, onMounted, defineExpose } from 'vue'
import axios from 'axios';
import { countAndSumBy } from '@/tool/utils'
import { pluck } from '@/tool/utils'
import { multiSortBy } from '@/tool/utils'
import { countByPropertyCombinations  } from '@/tool/utils'
import { getFormattedDateTime  } from '@/tool/utils'
import IntErrEcharts from './IntErrEcharts.vue'

const errorList = ref([])
const summary = ref([])
const valueList1 = ref([])
const valueList2 = ref([])
const valueList3 = ref([])
const valueList4 = ref([])
const valueList5 = ref([])
const typeAnalysis = ref([])
const CombinationsList = ref([])
const dateOfData = ref()
const errorListGet = async () => {
    try {
        const response = await axios.get(`${import.meta.env.VITE_API_URL}/dispensing/internalError`);
        console.log(response.data
        )
        dateOfData.value=getFormattedDateTime()
        errorList.value = response.data.reverse().slice(0, 300);
        summary.value =  multiSortBy(countAndSumBy(errorList.value, 'admin', 'score'),['sum','count'],false);
        typeAnalysis.value=multiSortBy(countAndSumBy(errorList.value, 'type', 'type'),['count'],false)
        CombinationsList.value= multiSortBy(countByPropertyCombinations(errorList.value,'admin','type' ),['admin','count'],false)
        valueList1.value = pluck(summary.value, 'category');
        valueList2.value = pluck(summary.value, 'count');
        valueList3.value = pluck(summary.value, 'sum');

        valueList4.value = pluck(typeAnalysis.value, 'category');
        valueList5.value = pluck(typeAnalysis.value, 'count');

        
        console.log(errorList.value, summary.value,valueList1.value,valueList2.value,valueList3.value,typeAnalysis.value,CombinationsList.value,dateOfData.value)
    } catch (error) {
        console.error(error);
    }
};

onMounted(() => {
    errorListGet();
});

defineExpose({
    errorListGet
});

</script>
<template>
    <div>
        <div class='InternalError'>
            <p>{{ dateOfData }}</p>
            <h1>内差列表</h1>
            <p>差错者-类型-日期</p>
            <ul>
                <li v-for="(item, index) in errorList" :key="item.id">
                    {{ index + 1 }} {{ item.admin }} - {{ item.type }} - {{ item.monthOfData }}
                </li>
            </ul>
        </div>
        <div class='InternalError'>
            <h1>统计</h1>
            <p>差错者-数量-分值</p>
            <ul>
                <li v-for="(item, index) in summary" :key="item.id">
                    {{ index + 1 }} {{ item.category }} - {{ item.count }} - {{ item.sum }}
                </li>
            </ul>
        </div>
        <div class="IntErrEcharts">
            <IntErrEcharts :personList="valueList1" :countList="valueList2" :sumList="valueList3" :typeList="valueList4" :typeCountList="valueList5" :typeData="CombinationsList"
            v-if="valueList1.length && valueList2.length && valueList3.length"/>

        </div>
    </div>
</template>
<style scoped>
p{
    text-align: left;
    margin-left: 40px;
}
.InternalError {
    display: flex;
    flex-direction: column;
    margin-top: 100px;
    padding-top: 40px;
    width: 100%;
}

ul li {
    flex: 1;
    width: 100%;
    list-style-type: none;
    border-bottom: solid 1px grey;
    text-align: left;
}

ul {
    padding: 40px;
}
.IntErrEcharts{
    margin-bottom: 50px;
}
</style>