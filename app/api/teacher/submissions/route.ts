import { NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDb } from "@/lib/mongodb"
import { getSession } from "@/lib/auth"
import type { Submission, Practical } from "@/lib/types"

export async function GET(req: Request) {
  const session = await getSession()
  
  if (!session || session.role !== "teacher") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(req.url)
    const practicalId = searchParams.get("practicalId")

    if (!practicalId) {
      return NextResponse.json(
        { error: "Practical ID is required" },
        { status: 400 }
      )
    }

    const db = await getDb()

    // Verify the practical belongs to this teacher
    const practical = await db.collection<Practical>("practicals").findOne({
      _id: new ObjectId(practicalId),
      teacherId: new ObjectId(session.id),
    })

    if (!practical) {
      return NextResponse.json(
        { error: "Practical not found" },
        { status: 404 }
      )
    }

    const submissions = await db
      .collection<Submission>("submissions")
      .find({ practicalId: new ObjectId(practicalId) })
      .sort({ submittedAt: -1 })
      .toArray()

    return NextResponse.json({ 
      submissions,
      practical: {
        _id: practical._id,
        subjectName: practical.subjectName,
        description: practical.description,
      }
    })
  } catch (error) {
    console.error("Error fetching submissions:", error)
    return NextResponse.json(
      { error: "Failed to fetch submissions" },
      { status: 500 }
    )
  }
}
