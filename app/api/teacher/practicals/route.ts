import { NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDb } from "@/lib/mongodb"
import { getSession } from "@/lib/auth"
import type { Practical } from "@/lib/types"

export async function GET() {
  const session = await getSession()
  
  if (!session || session.role !== "teacher") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const db = await getDb()
    const practicals = await db
      .collection<Practical>("practicals")
      .find({ teacherId: new ObjectId(session.id) })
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

export async function POST(req: Request) {
  const session = await getSession()
  
  if (!session || session.role !== "teacher") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { subjectName, description } = await req.json()

    if (!subjectName || !description) {
      return NextResponse.json(
        { error: "Subject name and description are required" },
        { status: 400 }
      )
    }

    const db = await getDb()

    const practical: Practical = {
      subjectName,
      description,
      teacherId: new ObjectId(session.id),
      teacherName: session.name,
      class: session.class!,
      createdAt: new Date(),
    }

    const result = await db.collection<Practical>("practicals").insertOne(practical)

    return NextResponse.json({
      success: true,
      practical: {
        ...practical,
        _id: result.insertedId,
      },
    })
  } catch (error) {
    console.error("Error creating practical:", error)
    return NextResponse.json(
      { error: "Failed to create practical" },
      { status: 500 }
    )
  }
}

export async function DELETE(req: Request) {
  const session = await getSession()
  
  if (!session || session.role !== "teacher") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json(
        { error: "Practical ID is required" },
        { status: 400 }
      )
    }

    const db = await getDb()

    // Delete the practical
    const result = await db.collection<Practical>("practicals").deleteOne({
      _id: new ObjectId(id),
      teacherId: new ObjectId(session.id),
    })

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: "Practical not found" },
        { status: 404 }
      )
    }

    // Also delete all submissions for this practical
    await db.collection("submissions").deleteMany({
      practicalId: new ObjectId(id),
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting practical:", error)
    return NextResponse.json(
      { error: "Failed to delete practical" },
      { status: 500 }
    )
  }
}
