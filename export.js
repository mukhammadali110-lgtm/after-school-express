// export.js - saves every collection to a JSON file for submission.
// Run with:  npm run export
// Writes ../exports/lesson.json, ../exports/order.json and ../exports/teacher.json
// Each file is a JSON array in MongoDB Extended JSON, so ObjectIds and dates
// keep their type, e.g. { "$oid": "..." } and { "$date": "..." }.

try { process.loadEnvFile() } catch {} // read .env if there is one

const fs = require('fs')
const path = require('path')
// EJSON comes with the mongodb driver (it is part of the bson package).
const { EJSON } = require('mongodb').BSON
const { connectDb, closeDb } = require('./db')

// The exports folder sits next to express-app.
const exportDir = path.join(__dirname, '..', 'exports')
const collections = ['lesson', 'order', 'teacher']

async function exportAll() {
  const db = await connectDb()

  // Create the folder if it is not there yet.
  fs.mkdirSync(exportDir, { recursive: true })

  for (const name of collections) {
    const docs = await db.collection(name).find({}).toArray()
    // EJSON.stringify works like JSON.stringify but writes MongoDB types.
    // The 2 means "indent with 2 spaces" so the file is easy to read.
    const text = EJSON.stringify(docs, null, 2, { relaxed: true })
    const file = path.join(exportDir, `${name}.json`)
    fs.writeFileSync(file, text + '\n')
    console.log(`Wrote ${docs.length} documents to ${file}`)
  }
}

// Run the export, then close the connection so the script can exit.
exportAll()
  .catch((err) => {
    console.error('Export failed:', err.message)
    process.exitCode = 1
  })
  .finally(() => closeDb())
