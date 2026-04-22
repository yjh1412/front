<script setup>
import { ref, onMounted, defineExpose } from 'vue'
import axios from 'axios';
const userList = ref([])
const userListGet = async () => {
  try {
    const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/users`);
    userList.value = response.data.reverse();
  } catch (error) {
    console.error(error);
  }
};

onMounted(() => {
  userListGet();
});

defineExpose({
  userListGet
});

</script>
<template>
  <div class=''>
    <div class='user-list'>
      <h1>User List</h1>
      <ul>
        <li v-for="user in userList" :key="user.id">
          {{ user.name }} - {{ user.age }}
        </li>
      </ul>
    </div>
  </div>
</template>
<style scoped>
.user-list {
  padding: 20px;
}

.user-list h1 {
  margin-bottom: 20px;
}

.user-list ul {
  list-style-type: none;
  padding: 0;
}

.user-list li {
  margin: 5px 0;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 5px;
}
</style>