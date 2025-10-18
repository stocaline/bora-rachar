import 'dotenv/config'
import 'express-async-errors'
import express from 'express'
import cors from 'cors'
import { router } from './routes'
import { errorHandler } from './middleware/errorHandler'

const app = express()

app.use(cors())
app.use(express.json())

app.get('/', (req, res) => {
  res.json({
    message: 'API Bora Rachar',
    version: '1.0.0',
    status: 'running',
  })
})

app.use('/api', router)

app.use(errorHandler)

const PORT = process.env.PORT || 3333

app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`)
})
