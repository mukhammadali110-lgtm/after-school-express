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

module.exports = router
