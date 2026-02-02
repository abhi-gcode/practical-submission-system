import { NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { getSession } from "@/lib/auth"
import type { Practical } from "@/lib/types"

export async function GET() {
  const session = await getSession()
  
  if (!session || session.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const db = await getDb()
    
    // Get practicals for the student's class
    const practicals = await db
      .collection<Practical>("practicals")
      .find({ class: session.class })
      .sort({ createdAt: -1 })
      .toArray()

    return NextResponse.json({ practicals })
  } catch (error) {
    console.error("Error fetching practicals:", error)
    return NextResponse.json(
      { error: "Failed to fetch practicals" },
      { status: 500 }
    )
  }
}
