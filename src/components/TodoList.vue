<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'

interface Todo {
  id: number
  text: string
  done: boolean
}

const newTodo = ref('')
const todos = ref<Todo[]>([])
const loading = ref(false)
const error = ref('')
const successMessage = ref('')
const editingId = ref<number | null>(null)
const editingText = ref('')
const deletedTodo = ref<Todo | null>(null)
const showUndo = ref(false)

let messageTimeout: number | null = null

function showMessage(message: string, isError = false, showUndoButton = false) {
  if (messageTimeout) {
    clearTimeout(messageTimeout)
  }

  if (isError) {
    error.value = message
    successMessage.value = ''
    showUndo.value = false
  } else {
    successMessage.value = message
    error.value = ''
    showUndo.value = showUndoButton
  }

  messageTimeout = setTimeout(() => {
    error.value = ''
    successMessage.value = ''
    showUndo.value = false
    deletedTodo.value = null
  }, 5000)
}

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
    showMessage('Failed to load todos', true)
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
    showMessage('Todo added successfully!')
  } catch (err) {
    showMessage('Failed to add todo', true)
    console.error(err)
  }
}

async function removeTodo(id: number) {
  try {
    // Store the todo before deleting for undo functionality
    const todoToDelete = todos.value.find((todo) => todo.id === id)
    if (!todoToDelete) return

    await fetch(`${API_URL}/todos/${id}`, { method: 'DELETE' })
    todos.value = todos.value.filter((todo) => todo.id !== id)

    deletedTodo.value = { ...todoToDelete }
    showMessage('Todo deleted successfully!', false, true)
  } catch (err) {
    showMessage('Failed to delete todo', true)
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

    // Update local state
    const todo = todos.value.find((t) => t.id === id)
    if (todo) {
      todo.done = done
    }
  } catch (err) {
    showMessage('Failed to update todo', true)
    console.error(err)
  }
}

async function undoDelete() {
  if (!deletedTodo.value) return

  try {
    // Re-add the todo to the database
    const response = await fetch(`${API_URL}/todos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: deletedTodo.value.text,
        done: deletedTodo.value.done,
      }),
    })

    const newTodo = await response.json()

    // Add back to the list
    todos.value.push(newTodo)

    // Clear the deleted todo and message
    deletedTodo.value = null
    showUndo.value = false
    successMessage.value = ''

    if (messageTimeout) {
      clearTimeout(messageTimeout)
    }

    showMessage('Todo restored successfully!')
  } catch (err) {
    showMessage('Failed to undo delete', true)
    console.error(err)
  }
}

function startEditing(todo: Todo) {
  editingId.value = todo.id
  editingText.value = todo.text
}

function cancelEditing() {
  editingId.value = null
  editingText.value = ''
}

function handleClickOutside(event: MouseEvent) {
  const target = event.target as HTMLElement
  // Check if click is outside the editing container
  if (!target.closest('.todo-edit-container') && editingId.value !== null) {
    saveEdit(editingId.value)
  }
}

watch(editingId, (newVal) => {
  if (newVal !== null) {
    // Add listener after a small delay to avoid immediate trigger
    setTimeout(() => {
      document.addEventListener('click', handleClickOutside)
    }, 0)
  } else {
    document.removeEventListener('click', handleClickOutside)
  }
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})

async function saveEdit(id: number) {
  if (editingText.value.trim() === '') return

  try {
    console.log('Saving edit for todo', id, 'with text:', editingText.value)

    const response = await fetch(`${API_URL}/todos/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: editingText.value }),
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const result = await response.json()
    console.log('Update response:', result)

    // Use the data returned from the server to ensure we have the DB state
    if (result.success && result.todo) {
      const todo = todos.value.find((t) => t.id === id)
      if (todo) {
        todo.text = result.todo.text
        todo.done = result.todo.done
      }
      console.log('Todo updated successfully in local state')
      showMessage('Todo updated successfully!')
    } else {
      console.error('Update failed:', result)
      showMessage('Failed to update todo text', true)
    }

    cancelEditing()
  } catch (err) {
    showMessage('Failed to update todo text', true)
    console.error('Error updating todo:', err)
  }
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4">
    <div class="max-w-2xl mx-auto bg-white rounded-lg shadow-lg p-8">
      <h1 class="text-4xl font-bold text-gray-800 mb-8 text-center">Todo App</h1>
      <!-- <button
        @click="$emit('hide')"
        class="mb-6 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition duration-200"
      >
        Back to Welcome
      </button> -->

      <div v-if="error" class="mb-4 p-3 bg-red-100 text-red-700 rounded-lg">
        {{ error }}
      </div>

      <div
        v-if="successMessage"
        class="mb-4 p-3 bg-green-100 text-green-700 rounded-lg flex items-center justify-between"
      >
        <span>{{ successMessage }}</span>
        <button
          v-if="showUndo"
          @click="undoDelete"
          class="ml-4 px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition duration-200 font-semibold"
        >
          Undo
        </button>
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
          class="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
          :class="{ 'opacity-60': todo.done }"
        >
          <div v-if="editingId === todo.id" class="flex items-center gap-2 todo-edit-container">
            <input
              v-model="editingText"
              @keyup.enter="saveEdit(todo.id)"
              @keyup.esc="cancelEditing"
              type="text"
              class="flex-1 px-3 py-2 border border-blue-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              autofocus
            />
            <button
              @click="saveEdit(todo.id)"
              class="px-3 py-1 text-sm bg-green-500 text-white rounded hover:bg-green-600 transition duration-200"
            >
              Save
            </button>
            <button
              @click="cancelEditing"
              class="px-3 py-1 text-sm bg-gray-400 text-white rounded hover:bg-gray-500 transition duration-200"
            >
              Cancel
            </button>
          </div>
          <div v-else class="flex items-center gap-3">
            <input
              type="checkbox"
              :checked="todo.done"
              @change="(e) => updateTodoDone(todo.id, (e.target as HTMLInputElement).checked)"
              class="w-5 h-5 text-blue-500 rounded cursor-pointer"
            />
            <span
              @dblclick="startEditing(todo)"
              class="flex-1 text-gray-700 cursor-pointer"
              :class="{ 'line-through text-gray-400': todo.done }"
            >
              {{ todo.text }}
            </span>
            <button
              @click="startEditing(todo)"
              class="px-3 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600 transition duration-200"
            >
              Edit
            </button>
            <button
              @click="removeTodo(todo.id)"
              class="px-3 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600 transition duration-200"
            >
              Delete
            </button>
          </div>
        </li>
      </ul>

      <p v-if="todos.length === 0" class="text-center text-gray-400 mt-8">No todos yet</p>
    </div>
  </div>
</template>
