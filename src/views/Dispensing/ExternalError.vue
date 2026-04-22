<script setup>
import { ref, onMounted, defineExpose } from 'vue'
import axios from 'axios';
const serverData = ref([])
const errorListGet = async () => {
    try {
        const response = await axios.get('http://192.168.10.105:3000/dispensing/externalError');
        serverData.value = response.data
        console.log(serverData.value)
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
  <div class=''>
    我是外差主页
    {{ serverData }}
  </div>
</template>
<style scoped>
</style>