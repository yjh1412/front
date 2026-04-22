<template>
    <header>
      <nav>
        <ul>
          <li><router-link to="/">主页</router-link></li>
          <li><router-link to="/dataStore">数据</router-link></li>
          <li><router-link to="/DrugInventory">盘点</router-link></li>
          <li><router-link to="/about">关于</router-link></li>
        </ul>
      </nav>
    </header>
  </template>
  
  <script setup>
  </script>
  
  <style scoped>
  header {
    z-index: 999;
    position:fixed;
    top:0;
    width: 100%;
    background-color: #333;
    color: white;
    /* padding: 1rem; */
    height: 50px;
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
  }
  </style>
  