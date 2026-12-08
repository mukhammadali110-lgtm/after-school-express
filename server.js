// server.js - the Express back end for the after-school lessons shop.

// Load variables from a local .env file if there is one (Node >= 20.12).
// If the file is missing (for example on Render), we just carry on.
try { process.loadEnvFile() } catch {}

const express = require('express')
const { connectDb } = require('./db')
const lessonsRoutes = require('./routes/lessons')
const ordersRoutes = require('./routes/orders')

// Create the Express application.
const app = express()

// Render (and other hosts) give us the port in PORT; locally we use 3000.
const PORT = process.env.PORT || 3000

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

// Connect to MongoDB first, then start listening for requests.
// If the database cannot be reached there is no point running, so we stop.
connectDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server listening on port ${PORT}`)
    })
  })
  .catch((err) => {
    console.error('Could not connect to MongoDB:', err.message)
    process.exit(1)
  })
