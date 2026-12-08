// seed.js - fills the database with the starting lessons and teachers.
// Run with:  npm run seed
// It deletes (drops) the lesson and teacher collections and inserts them again.
// Orders are left alone, unless you run:  node seed.js --reset-orders

try { process.loadEnvFile() } catch {} // read .env if there is one

const { connectDb, closeDb } = require('./db')

// The 12 lessons. Every lesson starts with 5 spaces.
// icon = Font Awesome icon shown on the card; rating = stars out of 5 (made-up demo data).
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

// The 6 teachers and the topics they teach (2 each).
// We swap the topics for the real lesson _ids after inserting the lessons.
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

  // 1. Remove the old data. drop() just returns false if the collection
  //    does not exist yet, so this also works on an empty database.
  await db.collection('lesson').drop()
  await db.collection('teacher').drop()
  if (process.argv.includes('--reset-orders')) {
    await db.collection('order').drop()
    console.log('Orders removed (--reset-orders)')
  }

  // 2. Insert the lessons. insertMany gives back the new _id of each one.
  const result = await db.collection('lesson').insertMany(lessons)
  console.log(`Inserted ${result.insertedCount} lessons`)

  // Make a lookup table: topic -> _id, e.g. { Maths: ObjectId('...') }
  const idByTopic = {}
  lessons.forEach((lesson, index) => {
    idByTopic[lesson.topic] = result.insertedIds[index]
  })

  // 3. Build the teacher documents with lessonIDs instead of topic names.
  const teacherDocs = teachers.map((t) => ({
    firstName: t.firstName,
    lastName: t.lastName,
    lessonIDs: t.topics.map((topic) => idByTopic[topic])
  }))
  const teacherResult = await db.collection('teacher').insertMany(teacherDocs)
  console.log(`Inserted ${teacherResult.insertedCount} teachers`)
}

// Run the seed, then always close the connection so the script can exit.
seed()
  .catch((err) => {
    console.error('Seeding failed:', err.message)
    process.exitCode = 1
  })
  .finally(() => closeDb())
