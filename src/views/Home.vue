<script setup>
import { ref } from 'vue'
// import index from '@/components/index.vue'
import Parent from '@/components/Parent.vue'
import EChartsComponent from '@/components/EChartsComponent.vue';
import { useLinkStore } from '@/stores/linkStore';
const linkStore = useLinkStore();
const linkList = linkStore.quickLinks;
console.log(linkList)
</script>
<template>
  <div class='main'>
    <div class=''>
      <Parent :linkList='linkList' />
      <h1>Home Page</h1>
      <p>Welcome to the home page!</p>
      <EChartsComponent />
      <router-view />
    </div>


  </div>
</template>
<style scoped>
.main {
  display: flex;
  flex-direction: column;
}

.echart {
  flex: 1;
  width: 100%;
}
</style>