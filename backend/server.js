import express from 'express'
import Database from 'better-sqlite3'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const app = express()
const port = 3001

// Middleware
app.use(
  cors({
    origin: [
      'http://localhost:5173',
      'http://localhost:5174',
      'http://127.0.0.1:5173',
      'http://127.0.0.1:5174',
    ],
    credentials: true,
  }),
)
app.use(express.json())

// Initialize database
const dbPath = path.join(__dirname, 'todos.db')
console.log('Database path:', dbPath)
const db = new Database(dbPath)

console.log('Database initialized')

// Create todos table if it doesn't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS todos (
    id INTEGER PRIMARY KEY,
    text TEXT NOT NULL,
    done INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`)

console.log('Database table created')

// Routes
app.get('/test', (req, res) => {
  res.json({ message: 'Server is working' })
})

app.get('/api/debug/todos', (req, res) => {
  try {
    const todos = db.prepare('SELECT * FROM todos ORDER BY created_at DESC').all()
    res.json(todos)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.get('/api/todos', (req, res) => {
  try {
    const todos = db.prepare('SELECT id, text, done FROM todos ORDER BY created_at DESC').all()
    res.json(
      todos.map((todo) => ({
        id: todo.id,
        text: todo.text,
        done: Boolean(todo.done),
      })),
    )
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.post('/api/todos', (req, res) => {
  try {
    const { text } = req.body
    if (!text || text.trim() === '') {
      return res.status(400).json({ error: 'Text is required' })
    }

    const result = db.prepare('INSERT INTO todos (text, done) VALUES (?, ?)').run(text, 0)
    res.json({
      id: result.lastInsertRowid,
      text,
      done: false,
    })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.put('/api/todos/:id', (req, res) => {
  try {
    const { id } = req.params
    const { done, text } = req.body

    console.log(`PUT /api/todos/${id}`, { done, text })

    // Build dynamic update query based on provided fields
    const updates = []
    const params = []

    if (done !== undefined) {
      updates.push('done = ?')
      params.push(done ? 1 : 0)
    }

    if (text !== undefined) {
      updates.push('text = ?')
      params.push(text)
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' })
    }

    params.push(id)
    const query = `UPDATE todos SET ${updates.join(', ')} WHERE id = ?`
    console.log('Executing query:', query, 'with params:', params)

    const result = db.prepare(query).run(...params)
    console.log('Update result:', result)
    console.log('Changes:', result.changes, 'Last row id:', result.lastInsertRowid)

    // Fetch and return the updated todo to verify the update worked
    const updatedTodo = db.prepare('SELECT id, text, done FROM todos WHERE id = ?').get(id)
    console.log('Fetched updated todo from DB:', updatedTodo)

    if (updatedTodo) {
      res.json({
        success: true,
        todo: {
          id: updatedTodo.id,
          text: updatedTodo.text,
          done: Boolean(updatedTodo.done),
        },
      })
    } else {
      console.warn('Todo not found after update!')
      res.json({ success: false, error: 'Todo not found after update' })
    }
  } catch (error) {
    console.error('Error updating todo:', error)
    res.status(500).json({ error: error.message })
  }
})

app.delete('/api/todos/:id', (req, res) => {
  try {
    const { id } = req.params
    db.prepare('DELETE FROM todos WHERE id = ?').run(id)
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.listen(port, () => {
  console.log(`Todo API server running at http://localhost:${port}`)
})

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason)
})

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error)
})
