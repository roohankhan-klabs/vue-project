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
const db = new Database(path.join(__dirname, 'todos.db'))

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
    const { done } = req.body

    db.prepare('UPDATE todos SET done = ? WHERE id = ?').run(done ? 1 : 0, id)
    res.json({ success: true })
  } catch (error) {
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
