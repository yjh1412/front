<script setup>
import { ref } from 'vue';
import Header from "./components/Header.vue"
import Footer from "./components/Footer.vue"
import AddUser from './components/AddUser.vue';
import usersList from './components/usersList.vue';

const usersListRef = ref(null);

const handleUserAdded = () => {
  usersListRef.value.userListGet();
};

</script>

<template>
  <div id="app">
    <Header/>
    <!-- <nav>
      <router-link to="/home">Home</router-link>
      <router-link to="/about">About</router-link>
    </nav> -->
    <router-view class="view"/>
    <!-- <AddUser @user-added="handleUserAdded"/>
    <usersList ref="usersListRef" /> -->

    <Footer/>
  </div>
</template>
 <style >

nav{
  display: flex;
  justify-content: space-around;
  /* font-size:xx-large; */
}

.view{
  margin-top: 50px;
  width: 100%;
}
</style>
