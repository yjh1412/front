<template>
    <div class="tapbar">
        <nav>
            <div v-for="(tab, index) in tabs" :key="index" @click="selectTab(tab)">


                <router-link :to="tab.path">{{ tab.label }}</router-link>

            </div>
        </nav>


    </div>
</template>

<script setup>
import { ref } from 'vue';

const tabs = ref([
    { label: '流通', value: 'Distribution', path: '/Distribution' },
    { label: '调剂', value: 'Dispensing', path: '/Dispensing' },
    { label: '设置', value: 'settings', path: '/settings' }
]);

const selectedTab = ref(tabs.value[0].value);

const selectTab = (tab) => {
    selectedTab.value = tab.value;
    // You can also emit an event or handle tab selection here
};
</script>

<style scoped>
/* .tapbar {
    width: 100%;
    font-size: xx-large;
    position: fixed;
    bottom: 0;
    display: flex;
    justify-content: space-around;
    background-color: #f1f1f1;
    padding: 10px;
  } */
.tapbar {
    position: fixed;
    bottom: 0;
    width: 100%;
    background-color: #a1a6b7;
    color: white;
    padding: 1rem;
}

nav ul {
    list-style: none;
    display: flex;
    gap: 1rem;
}

nav a {
    color: white;
    text-decoration: none;
}

nav a:hover {
    text-decoration: underline;
    color: #333;

}
</style>