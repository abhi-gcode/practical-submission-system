import { NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import bcrypt from "bcryptjs"
import { getDb } from "@/lib/mongodb"
import { getSession } from "@/lib/auth"
import type { User, ClassType } from "@/lib/types"

export async function GET() {
  const session = await getSession()
  
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const db = await getDb()
    const teachers = await db
      .collection<User>("users")
      .find({ role: "teacher" })
      .project({ password: 0 })
      .sort({ createdAt: -1 })
      .toArray()

    return NextResponse.json({ teachers })
  } catch (error) {
    console.error("Error fetching teachers:", error)
    return NextResponse.json(
      { error: "Failed to fetch teachers" },
      { status: 500 }
    )
  }
}

export async function POST(req: Request) {
  const session = await getSession()
  
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { name, email, username, password, classType } = await req.json()

    if (!name || !email || !username || !password || !classType) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      )
    }

    if (!["FY", "SY", "TY"].includes(classType)) {
      return NextResponse.json(
        { error: "Invalid class type" },
        { status: 400 }
      )
    }

    const db = await getDb()

    // Check if email or username already exists
    const existingUser = await db.collection<User>("users").findOne({
      $or: [{ email }, { username }],
    })

    if (existingUser) {
      return NextResponse.json(
        { error: "Email or username already exists" },
        { status: 400 }
      )
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const result = await db.collection<User>("users").insertOne({
      name,
      email,
      username,
      password: hashedPassword,
      role: "teacher",
      class: classType as ClassType,
      createdAt: new Date(),
    })

    return NextResponse.json({
      success: true,
      teacher: {
        _id: result.insertedId,
        name,
        email,
        username,
        class: classType,
        createdAt: new Date(),
      },
    })
  } catch (error) {
    console.error("Error creating teacher:", error)
    return NextResponse.json(
      { error: "Failed to create teacher" },
      { status: 500 }
    )
  }
}

export async function DELETE(req: Request) {
  const session = await getSession()
  
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json(
        { error: "Teacher ID is required" },
        { status: 400 }
      )
    }

    const db = await getDb()

    // Delete the teacher
    const result = await db.collection<User>("users").deleteOne({
      _id: new ObjectId(id),
      role: "teacher",
    })

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: "Teacher not found" },
        { status: 404 }
      )
    }

    // Also delete all practicals created by this teacher
    await db.collection("practicals").deleteMany({
      teacherId: new ObjectId(id),
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting teacher:", error)
    return NextResponse.json(
      { error: "Failed to delete teacher" },
      { status: 500 }
    )
  }
}
