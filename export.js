// export.js - saves the collections to json files
// run: npm run export

try { process.loadEnvFile() } catch {} // load .env

const fs = require('fs')
const path = require('path')
// EJSON keeps ObjectId and date types
const { EJSON } = require('mongodb').BSON
const { connectDb, closeDb } = require('./db')

// exports folder
const exportDir = path.join(__dirname, '..', 'exports')
const collections = ['lesson', 'order', 'teacher']

async function exportAll() {
  const db = await connectDb()

  // make the folder if needed
  fs.mkdirSync(exportDir, { recursive: true })

  for (const name of collections) {
    const docs = await db.collection(name).find({}).toArray()
    // save as json with 2 space indent
    const text = EJSON.stringify(docs, null, 2, { relaxed: true })
    const file = path.join(exportDir, `${name}.json`)
    fs.writeFileSync(file, text + '\n')
    console.log(`Wrote ${docs.length} documents to ${file}`)
  }
}

// run it and close the connection
exportAll()
  .catch((err) => {
    console.error('Export failed:', err.message)
    process.exitCode = 1
  })
  .finally(() => closeDb())
