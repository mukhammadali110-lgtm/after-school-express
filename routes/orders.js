// routes/orders.js - saving a new order, and counting enrolments from orders.

const express = require('express')
const { getDb, isValidId, ObjectId } = require('../db')

const router = express.Router()

// POST /orders
// Body: { name, phone, items: [{ lessonId, spaces }] }
// name is letters and spaces only; phone is numbers only.
// Replies 201 { message, orderId } or 400 { error } if the input is wrong.
// Note: this route does NOT change lesson spaces. The front end sends
// PUT /lessons/:id for that after the order is saved.
router.post('/orders', async (req, res, next) => {
  try {
    // req.body is undefined if no JSON was sent, so fall back to {}.
    const { name, phone, items } = req.body || {}

    // --- 1. Check the input -------------------------------------------------
    // Name: letters and spaces only (same rule as the front-end form).
    if (typeof name !== 'string' || !/^[A-Za-z]+( [A-Za-z]+)*$/.test(name.trim())) {
      return res.status(400).json({ error: 'Name must contain letters only.' })
    }
    // Phone: numbers only.
    if (typeof phone !== 'string' || !/^[0-9]+$/.test(phone.trim())) {
      return res.status(400).json({ error: 'Phone must contain numbers only.' })
    }
    // Items: a list with at least one lesson in it.
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'The order must contain at least one lesson.' })
    }
    // Each item needs a real lesson id and a whole number of spaces above 0.
    for (const item of items) {
      if (!item || !isValidId(item.lessonId)) {
        return res.status(400).json({ error: 'Each item needs a valid lessonId.' })
      }
      if (!Number.isInteger(item.spaces) || item.spaces < 1) {
        return res.status(400).json({ error: 'Each item needs spaces as a whole number of 1 or more.' })
      }
    }

    // --- 2. Build the order document ---------------------------------------
    const lessons = getDb().collection('lesson')
    const orderItems = [] // spaces per lesson, with the lesson topic
    const lessonIDs = []  // the different lesson ids in this order
    let totalSpaces = 0   // all spaces in the order added together

    for (const item of items) {
      const lessonId = new ObjectId(item.lessonId)

      // Look up the lesson so we can store its topic (and check it exists).
      const lesson = await lessons.findOne({ _id: lessonId })
      if (!lesson) {
        return res.status(400).json({ error: `No lesson with id ${item.lessonId}` })
      }

      orderItems.push({ lessonId: lessonId, topic: lesson.topic, spaces: item.spaces })
      totalSpaces += item.spaces

      // Only add each lesson id once.
      if (!lessonIDs.some((id) => id.equals(lessonId))) {
        lessonIDs.push(lessonId)
      }
    }

    const order = {
      name: name.trim(),
      phone: phone.trim(),
      lessonIDs: lessonIDs,
      spaces: totalSpaces,
      items: orderItems,
      createdAt: new Date()
    }

    // --- 3. Save it and reply ----------------------------------------------
    const result = await getDb().collection('order').insertOne(order)
    res.status(201).json({ message: 'Order saved', orderId: result.insertedId })
  } catch (err) {
    next(err)
  }
})

// GET /enrolment/:lessonid - how many spaces have been bought for one lesson.
// Replies { lessonId, topic, enrolment } where enrolment is the total spaces
// for this lesson across all orders.
router.get('/enrolment/:lessonid', async (req, res, next) => {
  try {
    const id = req.params.lessonid
    if (!isValidId(id)) {
      return res.status(400).json({ error: 'Invalid lesson id.' })
    }
    const lessonId = new ObjectId(id)

    const lesson = await getDb().collection('lesson').findOne({ _id: lessonId })
    if (!lesson) {
      return res.status(404).json({ error: 'Lesson not found.' })
    }

    // Find the orders that contain this lesson, then add up its spaces.
    const orders = await getDb().collection('order').find({ 'items.lessonId': lessonId }).toArray()

    let enrolment = 0
    for (const order of orders) {
      for (const item of order.items) {
        if (item.lessonId.equals(lessonId)) {
          enrolment += item.spaces
        }
      }
    }

    res.json({ lessonId: lessonId, topic: lesson.topic, enrolment: enrolment })
  } catch (err) {
    next(err)
  }
})

module.exports = router
