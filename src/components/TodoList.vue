<script setup lang="ts">
import { ref, onMounted } from 'vue'

interface Todo {
  id: number
  text: string
  done: boolean
}

const newTodo = ref('')
const todos = ref<Todo[]>([])
const loading = ref(false)
const error = ref('')

const API_URL = 'http://localhost:3001/api'

onMounted(async () => {
  await fetchTodos()
})

async function fetchTodos() {
  try {
    loading.value = true
    const response = await fetch(`${API_URL}/todos`)
    todos.value = await response.json()
  } catch (err) {
    error.value = 'Failed to load todos'
    console.error(err)
  } finally {
    loading.value = false
  }
}

async function addTodo() {
  if (newTodo.value.trim() === '') return

  try {
    const response = await fetch(`${API_URL}/todos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: newTodo.value }),
    })
    const todo = await response.json()
    todos.value.unshift(todo)
    newTodo.value = ''
  } catch (err) {
    error.value = 'Failed to add todo'
    console.error(err)
  }
}

async function removeTodo(id: number) {
  try {
    await fetch(`${API_URL}/todos/${id}`, { method: 'DELETE' })
    todos.value = todos.value.filter((todo) => todo.id !== id)
  } catch (err) {
    error.value = 'Failed to delete todo'
    console.error(err)
  }
}

async function updateTodoDone(id: number, done: boolean) {
  try {
    await fetch(`${API_URL}/todos/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ done }),
    })
  } catch (err) {
    error.value = 'Failed to update todo'
    console.error(err)
  }
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4">
    <div class="max-w-2xl mx-auto bg-white rounded-lg shadow-lg p-8">
      <h1 class="text-4xl font-bold text-gray-800 mb-8 text-center">Todo App</h1>
      <button
        @click="$emit('hide')"
        class="mb-6 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition duration-200"
      >
        Back to Welcome
      </button>

      <div v-if="error" class="mb-4 p-3 bg-red-100 text-red-700 rounded-lg">
        {{ error }}
      </div>

      <div v-if="loading" class="text-center text-gray-400">Loading todos...</div>
      <div v-if="!loading" class="flex gap-2 mb-6">
        <input
          v-model="newTodo"
          @keyup.enter="addTodo"
          type="text"
          placeholder="Add a new todo..."
          class="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
        />
        <button
          @click="addTodo"
          class="px-6 py-2 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600 transition duration-200"
        >
          Add
        </button>
      </div>

      <ul class="space-y-2">
        <li
          v-for="todo in todos"
          :key="todo.id"
          class="flex items-center gap-3 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
          :class="{ 'opacity-60': todo.done }"
        >
          <input
            type="checkbox"
            :checked="todo.done"
            @change="(e) => updateTodoDone(todo.id, (e.target as HTMLInputElement).checked)"
            class="w-5 h-5 text-blue-500 rounded cursor-pointer"
          />
          <span class="flex-1 text-gray-700" :class="{ 'line-through text-gray-400': todo.done }">
            {{ todo.text }}
          </span>
          <button
            @click="removeTodo(todo.id)"
            class="px-3 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600 transition duration-200"
          >
            Delete
          </button>
        </li>
      </ul>

      <p v-if="todos.length === 0" class="text-center text-gray-400 mt-8">No todos yet</p>
    </div>
  </div>
</template>
