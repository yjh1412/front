<template>
  <div class="container" @click="resetTimer">
    <div class='topNav'>
      <button @click="toggleSidebar">Toggle Sidebar</button>
      <Parent
        class="btn"
        :linkList="linkList"
        :class="{ 'sidebar-show': isSidebarVisible, 'sidebar-hide': !isSidebarVisible }"
        @click.stop="resetTimer"
      />
    </div>
    <div class='view'>
      <router-view />
    </div>
  </div>
</template>


<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import Parent from '@/components/Parent.vue';
import { defineProps, defineEmits } from 'vue';

const props = defineProps({
  linkList: Array
});

// const linkList = ref([
//   { id: 1, link: '/dataStore/drugInteraction', label: '药物配伍禁忌' },
//   { id: 2, link: '/dataStore/offLabel', label: '超说明书用药备案' },
//   { id: 3, link: '/dataStore/pharmacyQuery', label: '用药咨询' }
// ]);

const isSidebarVisible = ref(false);
let inactivityTimer = null;

function toggleSidebar() {
  isSidebarVisible.value = !isSidebarVisible.value;
  resetTimer(); // 重置定时器以防在打开时自动隐藏
}

function hideSidebar() {
  if (isSidebarVisible.value) {
    isSidebarVisible.value = false;
  }
}

function resetTimer() {
  // 清除之前的定时器
  if (inactivityTimer) {
    clearTimeout(inactivityTimer);
  }

  // 设置新的定时器
  inactivityTimer = setTimeout(hideSidebar, 13000); // 2秒无操作隐藏
}

// 在组件挂载和卸载时添加/移除事件监听器
onMounted(() => {
  document.addEventListener('click', resetTimer);
});

onUnmounted(() => {
  document.removeEventListener('click', resetTimer);
  if (inactivityTimer) {
    clearTimeout(inactivityTimer);
  }
});
</script>



<style scoped>
.topNav {
  display: flex;
}

.container {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100vh; /* 确保容器占满视口高度 */
}

.view {
  /* margin: 0; */
  flex: 1; /* 让 router-view 占据剩余空间 */
  width: 100%; /* 确保占据全部宽度 */
  overflow: auto; /* 处理可能的内容溢出 */
}

.btn {
  z-index: 9;
  margin: 0;
  position: absolute;
  top: 50px;
  left: -550px; /* 根据你的侧边栏宽度调整 */
  transition: left 0.3s ease;
}

.sidebar-show {
  left: 0;
}

.sidebar-hide {
  left: -550px; /* 根据你的侧边栏宽度调整 */
}
</style>



