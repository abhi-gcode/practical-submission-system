// This script initializes the database with the admin user
// Run with: npx tsx scripts/init-db.ts

import { MongoClient } from "mongodb"
import bcrypt from "bcryptjs"

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017"

async function initializeDatabase() {
  const client = new MongoClient(MONGODB_URI)
  
  try {
    await client.connect()
    console.log("Connected to MongoDB")
    
    const db = client.db("practical_submission")
    
    // Create collections
    const collections = ["users", "practicals", "submissions"]
    for (const collName of collections) {
      const exists = await db.listCollections({ name: collName }).hasNext()
      if (!exists) {
        await db.createCollection(collName)
        console.log(`Created collection: ${collName}`)
      }
    }
    
    // Create indexes
    await db.collection("users").createIndex({ email: 1 }, { unique: true })
    await db.collection("users").createIndex({ username: 1 }, { sparse: true })
    await db.collection("practicals").createIndex({ teacherId: 1 })
    await db.collection("practicals").createIndex({ class: 1 })
    await db.collection("submissions").createIndex({ practicalId: 1 })
    await db.collection("submissions").createIndex({ studentId: 1 })
    console.log("Created indexes")
    
    // Check if admin exists
    const adminExists = await db.collection("users").findOne({ role: "admin" })
    
    if (!adminExists) {
      // Create admin user
      const hashedPassword = await bcrypt.hash("admin123", 10)
      await db.collection("users").insertOne({
        name: "System Admin",
        email: "admin@system.com",
        password: hashedPassword,
        role: "admin",
        createdAt: new Date(),
      })
      console.log("Created admin user: admin@system.com / admin123")
    } else {
      console.log("Admin user already exists")
    }
    
    console.log("Database initialization complete!")
  } catch (error) {
    console.error("Error initializing database:", error)
  } finally {
    await client.close()
  }
}

initializeDatabase()
