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

// Put a backslash before characters that have a special meaning in a regular
// expression (like . * + ?), so the user's text is matched literally.
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// GET /search?q=term - lessons whose topic, location, price or space
// contains the search term, ignoring upper/lower case.
router.get('/search', async (req, res, next) => {
  try {
    // Read ?q= from the URL. If it is missing we use an empty string.
    const q = String(req.query.q || '').trim()
    const lessons = getDb().collection('lesson')

    // Empty search: just return all lessons.
    if (q === '') {
      return res.json(await lessons.find({}).toArray())
    }

    const pattern = escapeRegex(q)

    // price and space are numbers, so a normal regex cannot look at them.
    // In an aggregation we turn them into text with $toString and then use
    // $regexMatch on all four fields. options 'i' = case-insensitive.
    const results = await lessons.aggregate([
      {
        $match: {
          $expr: {
            $or: [
              { $regexMatch: { input: '$topic', regex: pattern, options: 'i' } },
              { $regexMatch: { input: '$location', regex: pattern, options: 'i' } },
              { $regexMatch: { input: { $toString: '$price' }, regex: pattern, options: 'i' } },
              { $regexMatch: { input: { $toString: '$space' }, regex: pattern, options: 'i' } }
            ]
          }
        }
      }
    ]).toArray()

    res.json(results)
  } catch (err) {
    next(err)
  }
})

// PUT /lessons/:id - change any fields of one lesson.
// Body examples: { "space": 3 }  or  { "price": 99, "location": "Barnet" }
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

    // Update the lesson and get back the new version of it.
    const updated = await getDb().collection('lesson').findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: changes },
      { returnDocument: 'after' }
    )
    if (!updated) {
      return res.status(404).json({ error: 'Lesson not found.' })
    }
    res.json(updated)
  } catch (err) {
    next(err)
  }
})

module.exports = router
