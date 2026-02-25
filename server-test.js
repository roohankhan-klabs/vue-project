import express from 'express'
import cors from 'cors'

const app = express()
const port = 3000

app.use(cors())
app.use(express.json())

app.get('/test', (req, res) => {
  res.json({ message: 'Server is working' })
})

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`)
})
