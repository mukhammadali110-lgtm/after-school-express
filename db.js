// db.js - connects to MongoDB once and shares the database with the routes.
// We use the official native driver ("mongodb"), not Mongoose.

const { MongoClient, ObjectId } = require('mongodb')

// The connection string is secret, so it comes from an environment variable
// (set in .env locally, or in the Render dashboard when deployed).
const uri = process.env.MONGODB_URI
const dbName = process.env.DB_NAME || 'afterschool'

// One client for the whole app. It keeps a pool of connections open.
let client = null
let db = null

// Open the connection. Call this once, before the server starts listening.
async function connectDb() {
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Copy .env.example to .env and fill it in.')
  }
  client = new MongoClient(uri)
  await client.connect()
  db = client.db(dbName)
  console.log(`Connected to MongoDB database "${dbName}"`)
  return db
}

// Give the routes the database object we connected to.
function getDb() {
  if (!db) {
    throw new Error('Database not connected yet. Call connectDb() first.')
  }
  return db
}

// Close the connection (used by seed.js and export.js so they can exit).
async function closeDb() {
  if (client) {
    await client.close()
  }
}

// True only for a 24-character hex string, the form of a MongoDB ObjectId.
// (ObjectId.isValid alone also accepts other strings, so we check the text.)
function isValidId(id) {
  return typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id)
}

module.exports = { connectDb, getDb, closeDb, isValidId, ObjectId }
