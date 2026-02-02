import { NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDb } from "@/lib/mongodb"
import { getSession } from "@/lib/auth"
import type { Submission, Practical, SubmissionStatus } from "@/lib/types"

export async function POST(req: Request) {
  const session = await getSession()
  
  if (!session || session.role !== "teacher") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { submissionId, status, rejectionReason } = await req.json()

    if (!submissionId || !status) {
      return NextResponse.json(
        { error: "Submission ID and status are required" },
        { status: 400 }
      )
    }

    if (!["approved", "rejected"].includes(status)) {
      return NextResponse.json(
        { error: "Invalid status" },
        { status: 400 }
      )
    }

    if (status === "rejected" && !rejectionReason) {
      return NextResponse.json(
        { error: "Rejection reason is required" },
        { status: 400 }
      )
    }

    const db = await getDb()

    // Get the submission and verify teacher has access
    const submission = await db.collection<Submission>("submissions").findOne({
      _id: new ObjectId(submissionId),
    })

    if (!submission) {
      return NextResponse.json(
        { error: "Submission not found" },
        { status: 404 }
      )
    }

    // Verify teacher owns the practical
    const practical = await db.collection<Practical>("practicals").findOne({
      _id: submission.practicalId,
      teacherId: new ObjectId(session.id),
    })

    if (!practical) {
      return NextResponse.json(
        { error: "You don't have access to this submission" },
        { status: 403 }
      )
    }

    const updateData: {
      status: SubmissionStatus
      reviewedAt: Date
      rejectionReason?: string
    } = {
      status: status as SubmissionStatus,
      reviewedAt: new Date(),
    }

    if (status === "rejected") {
      updateData.rejectionReason = rejectionReason
    }

    await db.collection<Submission>("submissions").updateOne(
      { _id: new ObjectId(submissionId) },
      { $set: updateData }
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error reviewing submission:", error)
    return NextResponse.json(
      { error: "Failed to review submission" },
      { status: 500 }
    )
  }
}
