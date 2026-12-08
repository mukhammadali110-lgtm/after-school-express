// server.js - the Express back end for the after-school lessons shop.

// Load variables from a local .env file if there is one (Node >= 20.12).
// If the file is missing (for example on Render), we just carry on.
try { process.loadEnvFile() } catch {}

const express = require('express')

// Create the Express application.
const app = express()

// Render (and other hosts) give us the port in PORT; locally we use 3000.
const PORT = process.env.PORT || 3000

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

// Start listening for requests.
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`)
})
