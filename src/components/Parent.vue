<template>
  <div >
    <ButtonGroup class="childrenBtn"
      :buttons="linkList" 
      :selectedId="selectedButtonId" 
      @buttonClick="handleButtonClick" 
    />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { defineProps, defineEmits } from 'vue';
import ButtonGroup from './ButtonGroup.vue';

const props = defineProps({
  linkList: Array
});



const selectedButtonId = ref(null);

const router = useRouter();

const handleButtonClick = (buttonId, link) => {
  selectedButtonId.value = buttonId;
  router.push(link);
  
};



</script>

<style scoped>
.childrenBtn{
  display: flex;
}
div{
  background-color: #fff;
}
</style>
