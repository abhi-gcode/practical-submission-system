import type { ObjectId } from "mongodb"

export type ClassType = "FY" | "SY" | "TY"
export type SubmissionStatus = "pending" | "approved" | "rejected"

export interface User {
  _id?: ObjectId
  name: string
  email: string
  password: string
  role: "admin" | "teacher" | "student"
  class?: ClassType
  rollNumber?: string
  username?: string
  createdAt: Date
}

export interface Practical {
  _id?: ObjectId
  subjectName: string
  description: string
  teacherId: ObjectId
  teacherName: string
  class: ClassType
  createdAt: Date
}

export interface Submission {
  _id?: ObjectId
  practicalId: ObjectId
  studentId: ObjectId
  studentName: string
  studentRollNumber: string
  fileName: string
  fileData: string // Base64 encoded file
  fileType: string
  status: SubmissionStatus
  rejectionReason?: string
  reviewedAt?: Date
  submittedAt: Date
}
