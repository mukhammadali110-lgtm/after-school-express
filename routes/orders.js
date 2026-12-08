// routes/orders.js - saving a new order, and counting enrolments from orders.

const express = require('express')
const { getDb, isValidId, ObjectId } = require('../db')

const router = express.Router()

// POST /orders
// Body: { firstName, lastName, email, phone, country, items: [{ lessonId, spaces }] }
// phone is digits only, country code first (e.g. 971501234567); country is
// the two-letter code picked in the form (e.g. AE). country is optional.
// Replies 201 { message, orderId } or 400 { error } if the input is wrong.
// Note: this route does NOT change lesson spaces. The front end sends
// PUT /lessons/:id for that after the order is saved.
router.post('/orders', async (req, res, next) => {
  try {
    // req.body is undefined if no JSON was sent, so fall back to {}.
    const { firstName, lastName, email, phone, country, items } = req.body || {}

    // --- 1. Check the input -------------------------------------------------
    // First name and surname: letters and spaces only (same rule as the front-end form).
    const lettersOnly = (value) => typeof value === 'string' && /^[A-Za-z ]+$/.test(value) && value.trim() !== ''
    if (!lettersOnly(firstName)) {
      return res.status(400).json({ error: 'First name must contain letters and spaces only.' })
    }
    if (!lettersOnly(lastName)) {
      return res.status(400).json({ error: 'Surname must contain letters and spaces only.' })
    }
    // Email: something@something.ending, no spaces.
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(email.trim())) {
      return res.status(400).json({ error: 'Email must look like name@example.com.' })
    }
    // Phone: digits only, 7 to 15 of them (the longest international number is 15).
    if (typeof phone !== 'string' || !/^[0-9]{7,15}$/.test(phone)) {
      return res.status(400).json({ error: 'Phone must contain 7 to 15 digits only.' })
    }
    // Country: optional, but if sent it must be two capital letters.
    if (country !== undefined && (typeof country !== 'string' || !/^[A-Z]{2}$/.test(country))) {
      return res.status(400).json({ error: 'Country must be a two-letter code such as AE.' })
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
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      name: firstName.trim() + ' ' + lastName.trim(), // full name, kept for easy reading
      email: email.trim().toLowerCase(),
      phone: phone,
      country: country || null,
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

    // Aggregation pipeline on the order collection:
    // 1. $unwind  - one document per item in each order's items list
    // 2. $match   - keep only the items for this lesson
    // 3. $group   - add up their spaces into one total
    const result = await getDb().collection('order').aggregate([
      { $unwind: '$items' },
      { $match: { 'items.lessonId': lessonId } },
      { $group: { _id: '$items.lessonId', total: { $sum: '$items.spaces' } } }
    ]).toArray()

    // No orders for this lesson yet -> the result list is empty -> 0.
    const enrolment = result.length > 0 ? result[0].total : 0

    res.json({ lessonId: lessonId, topic: lesson.topic, enrolment: enrolment })
  } catch (err) {
    next(err)
  }
})

module.exports = router
