// seed.js - adds the lessons and teachers to the database
// run: npm run seed

try { process.loadEnvFile() } catch {} // load .env

const { connectDb, closeDb } = require('./db')

// 12 lessons, each with 5 spaces
const lessons = [
  { topic: 'Maths', location: 'Dubai Marina', price: 490, space: 5, image: 'maths.svg', icon: 'fa-calculator', rating: 4.8 },
  { topic: 'English', location: 'Al Barsha', price: 390, space: 5, image: 'english.svg', icon: 'fa-book-open', rating: 4.6 },
  { topic: 'Science', location: 'Jumeirah', price: 440, space: 5, image: 'science.svg', icon: 'fa-flask', rating: 4.7 },
  { topic: 'Music', location: 'Downtown Dubai', price: 465, space: 5, image: 'music.svg', icon: 'fa-music', rating: 4.5 },
  { topic: 'Art', location: 'Dubai Marina', price: 345, space: 5, image: 'art.svg', icon: 'fa-palette', rating: 4.9 },
  { topic: 'Coding', location: 'Al Barsha', price: 590, space: 5, image: 'coding.svg', icon: 'fa-code', rating: 4.8 },
  { topic: 'Chess', location: 'Jumeirah', price: 295, space: 5, image: 'chess.svg', icon: 'fa-chess-knight', rating: 4.3 },
  { topic: 'Drama', location: 'Downtown Dubai', price: 370, space: 5, image: 'drama.svg', icon: 'fa-masks-theater', rating: 4.4 },
  { topic: 'Spanish', location: 'Al Reem Island', price: 415, space: 5, image: 'spanish.svg', icon: 'fa-language', rating: 4.2 },
  { topic: 'Robotics', location: 'Sharjah', price: 540, space: 5, image: 'robotics.svg', icon: 'fa-robot', rating: 4.7 },
  { topic: 'Dance', location: 'Al Ain', price: 320, space: 5, image: 'dance.svg', icon: 'fa-shoe-prints', rating: 4.6 },
  { topic: 'Swimming', location: 'Dubai Marina', price: 515, space: 5, image: 'swimming.svg', icon: 'fa-person-swimming', rating: 4.5 }
]

// 6 teachers, 2 lessons each
const teachers = [
  { firstName: 'Amara', lastName: 'Okafor', topics: ['Maths', 'Science'] },
  { firstName: 'Daniel', lastName: 'Reyes', topics: ['English', 'Drama'] },
  { firstName: 'Priya', lastName: 'Shah', topics: ['Coding', 'Robotics'] },
  { firstName: 'Tom', lastName: 'Whitfield', topics: ['Music', 'Dance'] },
  { firstName: 'Lena', lastName: 'Novak', topics: ['Art', 'Chess'] },
  { firstName: 'Sofia', lastName: 'Marin', topics: ['Spanish', 'Swimming'] }
]

async function seed() {
  const db = await connectDb()

  // 1. delete the old data
  await db.collection('lesson').drop()
  await db.collection('teacher').drop()
  if (process.argv.includes('--reset-orders')) {
    await db.collection('order').drop()
    console.log('Orders removed (--reset-orders)')
  }

  // 2. add the lessons
  const result = await db.collection('lesson').insertMany(lessons)
  console.log(`Inserted ${result.insertedCount} lessons`)

  // topic -> _id
  const idByTopic = {}
  lessons.forEach((lesson, index) => {
    idByTopic[lesson.topic] = result.insertedIds[index]
  })

  // 3. add the teachers with lesson ids
  const teacherDocs = teachers.map((t) => ({
    firstName: t.firstName,
    lastName: t.lastName,
    lessonIDs: t.topics.map((topic) => idByTopic[topic])
  }))
  const teacherResult = await db.collection('teacher').insertMany(teacherDocs)
  console.log(`Inserted ${teacherResult.insertedCount} teachers`)
}

// run it and close the connection
seed()
  .catch((err) => {
    console.error('Seeding failed:', err.message)
    process.exitCode = 1
  })
  .finally(() => closeDb())
