<template>
  <div>
    <form @submit.prevent="addRecord">
      <label for="name">Name:</label>
      <input type="text" id="name" v-model="record.name" required>
      <br>
      <label for="age">Age:</label>
      <input type="number" id="age" v-model="record.age" required>
      <br>
      <button type="submit">Add Record</button>
    </form>
    <p>{{ responseMessage }}</p>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import axios from 'axios';
const emit = defineEmits(['user-added']);

const record = ref({
  name: '',
  age: null,
});

const responseMessage = ref('');

const addRecord = async () => {
  try {
    const response = await axios.post(`${import.meta.env.VITE_API_URL}/api/users`, record.value);
    responseMessage.value = response.data;
    emit('user-added');
    record.value.name=''
    record.value.age=''
  } catch (error) {
    console.error(error);
  }
};
</script>