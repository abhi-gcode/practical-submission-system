import { NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDb } from "@/lib/mongodb"
import { getSession } from "@/lib/auth"
import type { Submission, Practical, User } from "@/lib/types"

export async function GET(req: Request) {
  const session = await getSession()
  
  if (!session || session.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(req.url)
    const practicalId = searchParams.get("practicalId")

    const db = await getDb()

    if (practicalId) {
      // Get submissions for a specific practical
      const submissions = await db
        .collection<Submission>("submissions")
        .find({
          practicalId: new ObjectId(practicalId),
          studentId: new ObjectId(session.id),
        })
        .sort({ submittedAt: -1 })
        .toArray()

      // Get the practical details
      const practical = await db
        .collection<Practical>("practicals")
        .findOne({ _id: new ObjectId(practicalId) })

      return NextResponse.json({ submissions, practical })
    } else {
      // Get all submissions for the student
      const submissions = await db
        .collection<Submission>("submissions")
        .find({ studentId: new ObjectId(session.id) })
        .sort({ submittedAt: -1 })
        .toArray()

      return NextResponse.json({ submissions })
    }
  } catch (error) {
    console.error("Error fetching submissions:", error)
    return NextResponse.json(
      { error: "Failed to fetch submissions" },
      { status: 500 }
    )
  }
}

export async function POST(req: Request) {
  const session = await getSession()
  
  if (!session || session.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { practicalId, fileName, fileData, fileType } = await req.json()

    if (!practicalId || !fileName || !fileData || !fileType) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      )
    }

    // Validate file type
    const allowedTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ]
    if (!allowedTypes.includes(fileType)) {
      return NextResponse.json(
        { error: "Only PDF, DOC, and DOCX files are allowed" },
        { status: 400 }
      )
    }

    const db = await getDb()

    // Verify the practical exists and is for the student's class
    const practical = await db.collection<Practical>("practicals").findOne({
      _id: new ObjectId(practicalId),
      class: session.class,
    })

    if (!practical) {
      return NextResponse.json(
        { error: "Practical not found" },
        { status: 404 }
      )
    }

    // Get student details
    const student = await db.collection<User>("users").findOne({
      _id: new ObjectId(session.id),
    })

    if (!student) {
      return NextResponse.json(
        { error: "Student not found" },
        { status: 404 }
      )
    }

    const submission: Submission = {
      practicalId: new ObjectId(practicalId),
      studentId: new ObjectId(session.id),
      studentName: session.name,
      studentRollNumber: student.rollNumber || "",
      fileName,
      fileData,
      fileType,
      status: "pending",
      submittedAt: new Date(),
    }

    const result = await db.collection<Submission>("submissions").insertOne(submission)

    return NextResponse.json({
      success: true,
      submission: {
        ...submission,
        _id: result.insertedId,
      },
    })
  } catch (error) {
    console.error("Error submitting practical:", error)
    return NextResponse.json(
      { error: "Failed to submit practical" },
      { status: 500 }
    )
  }
}
