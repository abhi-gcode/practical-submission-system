import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { getDb } from "@/lib/mongodb"
import { setSession, type UserPayload } from "@/lib/auth"
import type { User } from "@/lib/types"

export async function POST(req: Request) {
  try {
    const { email, username, password, role } = await req.json()

    if (!password || (!email && !username)) {
      return NextResponse.json(
        { error: "Email/Username and password are required" },
        { status: 400 }
      )
    }

    const db = await getDb()
    let user: User | null = null

    // For teachers, login with username
    if (role === "teacher" && username) {
      user = await db.collection<User>("users").findOne({
        username,
        role: "teacher",
      })
    } else {
      // For admin and students, login with email
      user = await db.collection<User>("users").findOne({ email })
    }

    if (!user) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      )
    }

    const passwordMatch = await bcrypt.compare(password, user.password)
    if (!passwordMatch) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      )
    }

    const payload: UserPayload = {
      id: user._id!.toString(),
      email: user.email,
      role: user.role,
      name: user.name,
      class: user.class,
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
    console.error("Login error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
