// server.js - the Express back end for the after-school lessons shop.

// Load variables from a local .env file if there is one (Node >= 20.12).
// If the file is missing (for example on Render), we just carry on.
try { process.loadEnvFile() } catch {}

const express = require('express')
const path = require('path')
const fs = require('fs')
const { connectDb } = require('./db')
const lessonsRoutes = require('./routes/lessons')
const ordersRoutes = require('./routes/orders')
const teachersRoutes = require('./routes/teachers')

// Create the Express application.
const app = express()

// Port: always 3000 on your own computer, because the front end
// (vue-app/js/config.js) looks for the API at http://localhost:3000.
// A PORT value in your shell or .env is ignored on purpose.
// Only on Render (which sets RENDER=true) do we use the port Render gives us.
const LOCAL_PORT = 3000
const PORT = process.env.RENDER ? Number(process.env.PORT) || 10000 : LOCAL_PORT

// ---------------------------------------------------------------------------
// Middleware 1: logger
// Prints one line for every request, for example:
//   [2026-12-08T10:00:00.000Z] GET /lessons -> 200 (12 ms)
// For POST and PUT it also prints the JSON body that was sent.
// ---------------------------------------------------------------------------
app.use((req, res, next) => {
  const start = Date.now() // remember when the request arrived

  // 'finish' fires after the response has been sent, so we know the status.
  res.on('finish', () => {
    const ms = Date.now() - start
    const time = new Date().toISOString()
    // originalUrl is the full URL, even inside a mounted path like /images.
    console.log(`[${time}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${ms} ms)`)

    // For POST and PUT also show what the client sent us.
    if ((req.method === 'POST' || req.method === 'PUT') && req.body) {
      console.log('  body:', JSON.stringify(req.body))
    }
  })

  next() // hand the request on to the next middleware
})

// ---------------------------------------------------------------------------
// Middleware 2: CORS, written by hand
// The Vue front end runs on a different address (GitHub Pages / localhost),
// so the browser needs these headers before it lets the page read our data.
// ---------------------------------------------------------------------------
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*') // any site may call us
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  // Before a POST/PUT with JSON the browser sends an OPTIONS "preflight"
  // request. We answer it straight away with 204 No Content.
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204)
  }
  next()
})

// ---------------------------------------------------------------------------
// Middleware 3: read JSON request bodies into req.body
// ---------------------------------------------------------------------------
app.use(express.json())

// ---------------------------------------------------------------------------
// Middleware 4: lesson images, written by hand
// GET /images/maths.svg sends public/images/maths.svg if the file exists,
// otherwise it replies 404 with a JSON error message.
// ---------------------------------------------------------------------------
const imagesDir = path.join(__dirname, 'public', 'images')

app.use('/images', (req, res) => {
  // Inside app.use('/images'), req.path is the rest of the URL, e.g. "/maths.svg".
  // path.basename keeps only the file name, so "../server.js" tricks do not work.
  const fileName = path.basename(req.path)
  const filePath = path.join(imagesDir, fileName)

  // fs.existsSync checks if the file is there; isFile() rules out folders.
  if (fileName && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    res.sendFile(fileName, { root: imagesDir }, (err) => {
      // If sending fails before anything went out, reply with the 404 JSON.
      if (err && !res.headersSent) {
        res.status(404).json({ error: `Image not found: ${fileName}` })
      }
    })
  } else {
    res.status(404).json({ error: `Image not found: ${fileName}` })
  }
})

// GET / - a short JSON list of the routes, handy to check the server is up.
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

// ---------------------------------------------------------------------------
// Routes (each file in routes/ holds a group of related routes)
// ---------------------------------------------------------------------------
app.use(lessonsRoutes)
app.use(ordersRoutes)
app.use(teachersRoutes)

// ---------------------------------------------------------------------------
// Middleware 5: anything not matched above is an unknown route -> 404 JSON.
// ---------------------------------------------------------------------------
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` })
})

// Error handler: Express calls this one (it has 4 arguments) when a route
// calls next(err). Bad JSON from express.json() arrives here with status 400.
app.use((err, req, res, next) => {
  const status = err.status || 500
  if (status === 500) {
    console.error(err) // show the full problem in the server log
  }
  res.status(status).json({ error: status === 500 ? 'Server error' : err.message })
})

// Connect to MongoDB first, then start listening for requests.
// If the database cannot be reached there is no point running, so we stop.
connectDb()
  .then(() => {
    // Express 5 passes a start-up error to this callback too, so only log on success
    const server = app.listen(PORT, (err) => {
      if (err) return
      console.log(`Server listening on http://localhost:${PORT}`)
    })
    // Port 3000 already taken (often an earlier copy of this server still running)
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
