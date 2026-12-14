// routes/lessons.js - routes that read or change lessons.

const express = require('express')
const { getDb, isValidId, ObjectId } = require('../db')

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

// GET /search?q=term - lessons whose topic, location, price or space
// contains the search term, ignoring upper/lower case.
router.get('/search', async (req, res, next) => {
  try {
    // Read ?q= from the URL (req.query). If it is missing we use an empty string.
    const q = String(req.query.q || '').trim().toLowerCase()

    // Get every lesson, then keep the ones where the text appears in any field.
    const lessons = await getDb().collection('lesson').find({}).toArray()
    const results = lessons.filter((lesson) =>
      lesson.topic.toLowerCase().includes(q) ||
      lesson.location.toLowerCase().includes(q) ||
      String(lesson.price).includes(q) ||
      String(lesson.space).includes(q)
    )

    // An empty search matches everything, so it returns all the lessons.
    res.json(results)
  } catch (err) {
    next(err)
  }
})

// PUT /lessons/:id - change any fields of one lesson.
// Body examples: { "space": 3 }  or  { "price": 399, "location": "Ajman" }
// We $set exactly the fields that were sent, so any attribute can be changed.
router.put('/lessons/:id', async (req, res, next) => {
  try {
    const id = req.params.id
    if (!isValidId(id)) {
      return res.status(400).json({ error: 'Invalid lesson id.' })
    }

    // The body must be a JSON object like { "space": 3 } (not a list).
    const body = req.body
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ error: 'Send a JSON object with the fields to change.' })
    }

    // Copy the fields, but never let anyone change the _id.
    const changes = { ...body }
    delete changes._id
    if (Object.keys(changes).length === 0) {
      return res.status(400).json({ error: 'Nothing to update: the body is empty.' })
    }

    // updateOne changes the first lesson that matches the _id.
    // $set changes only the fields that were sent.
    const result = await getDb().collection('lesson').updateOne(
      { _id: new ObjectId(id) },
      { $set: changes }
    )
    // matchedCount is 0 when no lesson has that _id.
    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'Lesson not found.' })
    }
    res.json({ message: 'Lesson updated' })
  } catch (err) {
    next(err)
  }
})

module.exports = router
