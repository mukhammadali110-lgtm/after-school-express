// routes/lessons.js - routes that read or change lessons.

const express = require('express')
const { getDb } = require('../db')

// A Router is a mini app: we add routes to it and server.js plugs it in.
const router = express.Router()

// GET /lessons - send back every lesson as a JSON array.
router.get('/lessons', async (req, res, next) => {
  try {
    const lessons = await getDb().collection('lesson').find({}).toArray()
    res.json(lessons)
  } catch (err) {
    next(err) // let the error handler in server.js reply with 500
  }
})

module.exports = router
