// express server for the after school app

// load .env file if there is one
try { process.loadEnvFile() } catch {}

const express = require('express')
const path = require('path')
const fs = require('fs')
const { connectDb } = require('./db')
const lessonsRoutes = require('./routes/lessons')
const ordersRoutes = require('./routes/orders')
const teachersRoutes = require('./routes/teachers')

// create the app
const app = express()

// render gives the port, on my laptop it is 3000
const PORT = process.env.PORT || 3000

// logger middleware - prints every request
app.use((req, res, next) => {
  const start = Date.now() // start time

  // runs when the response is sent
  res.on('finish', () => {
    const ms = Date.now() - start
    const time = new Date().toISOString()
    // full url
    console.log(`[${time}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${ms} ms)`)

    // show the body for post and put
    if ((req.method === 'POST' || req.method === 'PUT') && req.body) {
      console.log('  body:', JSON.stringify(req.body))
    }
  })

  next() // go to the next middleware
})

// cors so the vue app can call the api
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*') // allow any site
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  // browser sends OPTIONS first, answer with 204
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204)
  }
  next()
})

// read json body into req.body
app.use(express.json())

// images middleware - sends the image or 404
const imagesDir = path.join(__dirname, 'public', 'images')

app.use('/images', (req, res) => {
  // get only the file name
  const fileName = path.basename(req.path)
  const filePath = path.join(imagesDir, fileName)

  // check the file exists
  if (fileName && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    res.sendFile(fileName, { root: imagesDir }, (err) => {
      // if sending fails send 404
      if (err && !res.headersSent) {
        res.status(404).json({ error: `Image not found: ${fileName}` })
      }
    })
  } else {
    res.status(404).json({ error: `Image not found: ${fileName}` })
  }
})

// home route, shows the routes
app.get('/', (req, res) => {
  res.json({
    message: 'After-school lessons API',
    routes: [
      'GET /lessons',
      'GET /search?q=term',
      'POST /orders',
      'PUT /lessons/:id',
      'GET /teachers',
      'GET /teachers/:id/lessons',
      'GET /enrolment/:lessonid',
      'GET /images/:file'
    ]
  })
})

// routes
app.use(lessonsRoutes)
app.use(ordersRoutes)
app.use(teachersRoutes)

// 404 for unknown routes
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` })
})

// error handler (has 4 params)
app.use((err, req, res, next) => {
  const status = err.status || 500
  if (status === 500) {
    console.error(err) // log the error
  }
  res.status(status).json({ error: status === 500 ? 'Server error' : err.message })
})

// connect to mongodb then start the server
connectDb()
  .then(() => {
    // only log if it started ok
    const server = app.listen(PORT, (err) => {
      if (err) return
      console.log(`Server listening on http://localhost:${PORT}`)
    })
    // port already in use
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} is already in use. Stop the other program using it (or close the old terminal running this server) and run npm start again.`)
      } else {
        console.error('Server could not start:', err.message)
      }
      process.exit(1)
    })
  })
  .catch((err) => {
    console.error('Could not connect to MongoDB:', err.message)
    process.exit(1)
  })
