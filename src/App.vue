<script setup lang="ts">
import { ref } from 'vue'
import TodoList from './components/TodoList.vue'

const showTodos = ref(true)
</script>

<template>
  <div v-if="showTodos">
    <TodoList @hide="showTodos = false" />
  </div>
  <div v-else class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4">
    <div class="max-w-2xl mx-auto bg-white rounded-lg shadow-lg p-8">
      <h1 class="text-4xl font-bold text-gray-800 mb-8 text-center">Welcome</h1>
      <button
        @click="showTodos = true"
        class="w-full px-6 py-3 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600 transition duration-200"
      >
        Go to Todo App
      </button>
    </div>
  </div>
  <!-- <header>
    <img alt="Vue logo" class="logo" src="@/assets/logo.svg" width="125" height="125" />

    <div class="wrapper">
      <HelloWorld msg="You did it!" />

      <nav>
        <RouterLink to="/">Home</RouterLink>
        <RouterLink to="/about">About</RouterLink>
      </nav>
    </div>
  </header>

  <RouterView /> -->
</template>
