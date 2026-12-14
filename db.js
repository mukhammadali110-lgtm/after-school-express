// connect to mongodb (native driver, no mongoose)

const { MongoClient, ObjectId } = require('mongodb')

// connection string from .env or render
const uri = process.env.MONGODB_URI
const dbName = process.env.DB_NAME || 'afterschool'

// one client for the whole app
let client = null
let db = null

// connect once before the server starts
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

// return the database
function getDb() {
  if (!db) {
    throw new Error('Database not connected yet. Call connectDb() first.')
  }
  return db
}

// close the connection (used in seed and export)
async function closeDb() {
  if (client) {
    await client.close()
  }
}

// check the id is 24 hex characters
function isValidId(id) {
  return typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id)
}

module.exports = { connectDb, getDb, closeDb, isValidId, ObjectId }
