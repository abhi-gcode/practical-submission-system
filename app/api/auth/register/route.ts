import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { getDb } from "@/lib/mongodb"
import { setSession, type UserPayload } from "@/lib/auth"
import type { User, ClassType } from "@/lib/types"

export async function POST(req: Request) {
  try {
    const { name, email, password, rollNumber, classType } = await req.json()

    if (!name || !email || !password || !rollNumber || !classType) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      )
    }

    // Validate class type
    if (!["FY", "SY", "TY"].includes(classType)) {
      return NextResponse.json(
        { error: "Invalid class type" },
        { status: 400 }
      )
    }

    const db = await getDb()

    // Check if email already exists
    const existingUser = await db.collection<User>("users").findOne({ email })
    if (existingUser) {
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 400 }
      )
    }

    // Check if roll number already exists in the same class
    const existingRoll = await db.collection<User>("users").findOne({
      rollNumber,
      class: classType as ClassType,
      role: "student",
    })
    if (existingRoll) {
      return NextResponse.json(
        { error: "Roll number already exists in this class" },
        { status: 400 }
      )
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const result = await db.collection<User>("users").insertOne({
      name,
      email,
      password: hashedPassword,
      role: "student",
      rollNumber,
      class: classType as ClassType,
      createdAt: new Date(),
    })

    const payload: UserPayload = {
      id: result.insertedId.toString(),
      email,
      role: "student",
      name,
      class: classType as ClassType,
    }

    await setSession(payload)

    return NextResponse.json({
      success: true,
      user: {
        id: payload.id,
        name: payload.name,
        email: payload.email,
        role: payload.role,
        class: payload.class,
      },
    })
  } catch (error) {
    console.error("Registration error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
