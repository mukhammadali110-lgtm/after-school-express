// order routes

const express = require('express')
const { getDb, isValidId, ObjectId } = require('../db')

const router = express.Router()

// POST /orders - save a new order
// body: { name, phone, items: [{ lessonId, spaces }] }
router.post('/orders', async (req, res, next) => {
  try {
    // if no body use {}
    const { name, phone, items } = req.body || {}

    // 1. check the input
    // name - letters only
    if (typeof name !== 'string' || !/^[A-Za-z]+( [A-Za-z]+)*$/.test(name.trim())) {
      return res.status(400).json({ error: 'Name must contain letters only.' })
    }
    // phone - numbers only
    if (typeof phone !== 'string' || !/^[0-9]+$/.test(phone.trim())) {
      return res.status(400).json({ error: 'Phone must contain numbers only.' })
    }
    // at least one item
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'The order must contain at least one lesson.' })
    }
    // check each item
    for (const item of items) {
      if (!item || !isValidId(item.lessonId)) {
        return res.status(400).json({ error: 'Each item needs a valid lessonId.' })
      }
      if (!Number.isInteger(item.spaces) || item.spaces < 1) {
        return res.status(400).json({ error: 'Each item needs spaces as a whole number of 1 or more.' })
      }
    }

    // 2. make the order
    const lessons = getDb().collection('lesson')
    const orderItems = [] // spaces per lesson
    const lessonIDs = [] // lesson ids
    let totalSpaces = 0 // total spaces

    for (const item of items) {
      const lessonId = new ObjectId(item.lessonId)

      // find the lesson to get the topic
      const lesson = await lessons.findOne({ _id: lessonId })
      if (!lesson) {
        return res.status(400).json({ error: `No lesson with id ${item.lessonId}` })
      }

      orderItems.push({ lessonId: lessonId, topic: lesson.topic, spaces: item.spaces })
      totalSpaces += item.spaces

      // add each id once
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

    // 3. save it
    const result = await getDb().collection('order').insertOne(order)
    res.status(201).json({ message: 'Order saved', orderId: result.insertedId })
  } catch (err) {
    next(err)
  }
})

// GET /enrolment/:lessonid - how many spaces were bought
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

    // find orders with this lesson and add up the spaces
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
