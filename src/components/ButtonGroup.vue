<template>
  <div>
    <button 
      v-for="button in buttons" 
      :key="button.id" 
      :class="{ 'active': selectedId === button.id }"
      @click="handleClick(button)"
    >
      {{ button.label }}
    </button>
  </div>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue';

const props = defineProps({
  buttons: Array,
  selectedId: Number
});

const emit = defineEmits(['buttonClick']);

const handleClick = (button) => {
  emit('buttonClick', button.id, button.link);
};
</script>

<style scoped>
button {
  display: block;
  padding: 10px 20px;
  margin:  0;
  height: 55px;
  text-decoration: none;
  color: white;
  background-color: #b8d6f6;
  border: none;
  border-radius: 4px;
  text-align: center;
  transition: background-color 0.3s;
}

button.active {
  background-color: #0056b3;
}

button:hover {
  background-color: #0056b3;
}
</style>
