// lesson routes

const express = require('express')
const { getDb, isValidId, ObjectId } = require('../db')

// router for the lesson routes
const router = express.Router()

// GET /lessons - all lessons
router.get('/lessons', async (req, res, next) => {
  try {
    const lessons = await getDb().collection('lesson').find({}).toArray()
    res.json(lessons)
  } catch (err) {
    next(err) // send to error handler
  }
})

// GET /search?q= - search topic, location, price and space
router.get('/search', async (req, res, next) => {
  try {
    // search text from the url
    const q = String(req.query.q || '').trim().toLowerCase()

    // get all lessons and filter them
    const lessons = await getDb().collection('lesson').find({}).toArray()
    const results = lessons.filter((lesson) =>
      lesson.topic.toLowerCase().includes(q) ||
      lesson.location.toLowerCase().includes(q) ||
      String(lesson.price).includes(q) ||
      String(lesson.space).includes(q)
    )

    // empty search returns all
    res.json(results)
  } catch (err) {
    next(err)
  }
})

// PUT /lessons/:id - update any field
// e.g. { "space": 3 }
router.put('/lessons/:id', async (req, res, next) => {
  try {
    const id = req.params.id
    if (!isValidId(id)) {
      return res.status(400).json({ error: 'Invalid lesson id.' })
    }

    // body has to be an object
    const body = req.body
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ error: 'Send a JSON object with the fields to change.' })
    }

    // don't allow changing _id
    const changes = { ...body }
    delete changes._id
    if (Object.keys(changes).length === 0) {
      return res.status(400).json({ error: 'Nothing to update: the body is empty.' })
    }

    // update only the fields sent with $set
    const result = await getDb().collection('lesson').updateOne(
      { _id: new ObjectId(id) },
      { $set: changes }
    )
    // no lesson with this id
    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'Lesson not found.' })
    }
    res.json({ message: 'Lesson updated' })
  } catch (err) {
    next(err)
  }
})

module.exports = router
