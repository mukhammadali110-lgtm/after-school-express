// routes/teachers.js - the teachers and the lessons each one teaches.

const express = require('express')
const { getDb, isValidId, ObjectId } = require('../db')

const router = express.Router()

// GET /teachers - every teacher: { _id, firstName, lastName, lessonIDs }
router.get('/teachers', async (req, res, next) => {
  try {
    const teachers = await getDb().collection('teacher').find({}).toArray()
    res.json(teachers)
  } catch (err) {
    next(err)
  }
})

// GET /teachers/:id/lessons - one teacher and the full lessons they teach.
// Replies { teacher, lessons: [...] }
router.get('/teachers/:id/lessons', async (req, res, next) => {
  try {
    const id = req.params.id
    if (!isValidId(id)) {
      return res.status(400).json({ error: 'Invalid teacher id.' })
    }

    const teacher = await getDb().collection('teacher').findOne({ _id: new ObjectId(id) })
    if (!teacher) {
      return res.status(404).json({ error: 'Teacher not found.' })
    }

    // $in finds every lesson whose _id is in the teacher's lessonIDs list.
    const lessons = await getDb()
      .collection('lesson')
      .find({ _id: { $in: teacher.lessonIDs } })
      .toArray()

    res.json({ teacher: teacher, lessons: lessons })
  } catch (err) {
    next(err)
  }
})

module.exports = router
