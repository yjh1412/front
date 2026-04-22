<script setup>
import {ref} from 'vue'
import index from '@/components/index.vue'
import { useLinkStore } from '@/stores/linkStore';
const linkStore = useLinkStore();
const linkList = linkStore.distributionLinks;
</script>
<template>
  <div class=''>
    <index :linkList='linkList'/>
  </div>
</template>
<style scoped>
</style>
