"use client"

import React from "react"

import { useState, useEffect, useCallback, useRef, use } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useAuth } from "@/contexts/auth-context"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  ArrowLeft,
  Upload,
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  RefreshCw,
} from "lucide-react"

interface Submission {
  _id: string
  fileName: string
  fileData: string
  fileType: string
  status: "pending" | "approved" | "rejected"
  rejectionReason?: string
  submittedAt: string
  reviewedAt?: string
}

interface Practical {
  _id: string
  subjectName: string
  description: string
  teacherName: string
  class: string
  createdAt: string
}

export default function PracticalPage({
  params,
}: {
  params: Promise<{ practicalId: string }>
}) {
  const { practicalId } = use(params)
  const { user, loading } = useAuth()
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [practical, setPractical] = useState<Practical | null>(null)
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isUploading, setIsUploading] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`/api/student/submissions?practicalId=${practicalId}`)
      const data = await res.json()
      if (res.ok) {
        setSubmissions(data.submissions)
        setPractical(data.practical)
      }
    } catch {
      console.error("Failed to fetch data")
    } finally {
      setIsLoading(false)
    }
  }, [practicalId])

  useEffect(() => {
    if (!loading) {
      if (!user || user.role !== "student") {
        router.push("/login?role=student")
      } else {
        fetchData()
      }
    }
  }, [user, loading, router, fetchData])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Validate file type
      const allowedTypes = [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ]
      if (!allowedTypes.includes(file.type)) {
        setError("Only PDF, DOC, and DOCX files are allowed")
        setSelectedFile(null)
        return
      }

      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        setError("File size must be less than 10MB")
        setSelectedFile(null)
        return
      }

      setSelectedFile(file)
      setError("")
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) return

    setIsUploading(true)
    setError("")
    setSuccess("")

    try {
      // Convert file to base64
      const reader = new FileReader()
      reader.onload = async () => {
        const fileData = reader.result as string

        const res = await fetch("/api/student/submissions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            practicalId,
            fileName: selectedFile.name,
            fileData,
            fileType: selectedFile.type,
          }),
        })

        const data = await res.json()

        if (!res.ok) {
          setError(data.error)
          return
        }

        setSubmissions([data.submission, ...submissions])
        setSelectedFile(null)
        if (fileInputRef.current) {
          fileInputRef.current.value = ""
        }
        setSuccess("Practical submitted successfully!")
      }

      reader.onerror = () => {
        setError("Failed to read file")
      }

      reader.readAsDataURL(selectedFile)
    } catch {
      setError("Failed to upload file")
    } finally {
      setIsUploading(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved":
        return <CheckCircle className="h-5 w-5 text-success" />
      case "rejected":
        return <XCircle className="h-5 w-5 text-destructive" />
      default:
        return <Clock className="h-5 w-5 text-warning" />
    }
  }

  const getStatusBadge = (status: string) => {
    const styles = {
      pending: "bg-warning/10 text-warning-foreground border-warning/20",
      approved: "bg-success/10 text-success border-success/20",
      rejected: "bg-destructive/10 text-destructive border-destructive/20",
    }
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium ${styles[status as keyof typeof styles]}`}
      >
        {getStatusIcon(status)}
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    )
  }

  // Check if student can re-upload (has a rejected submission or no submission yet)
  const latestSubmission = submissions[0]
  const canUpload = !latestSubmission || latestSubmission.status === "rejected"

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto flex h-16 items-center gap-4 px-4">
          <Link href="/student">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
          <div className="h-6 w-px bg-border" />
          <div>
            <h1 className="font-semibold">{practical?.subjectName || "Practical"}</h1>
            <p className="text-sm text-muted-foreground">Submit your work</p>
          </div>
        </div>
      </header>

      <main className="container mx-auto p-4">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Practical Details & Upload */}
          <div className="flex flex-col gap-6">
            {/* Practical Info */}
            {practical && (
              <Card>
                <CardHeader>
                  <CardTitle>{practical.subjectName}</CardTitle>
                  <CardDescription>By {practical.teacherName}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {practical.description}
                  </p>
                  <p className="mt-4 text-xs text-muted-foreground">
                    Posted: {new Date(practical.createdAt).toLocaleDateString()}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Upload Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="h-5 w-5" />
                  Submit Practical
                </CardTitle>
                <CardDescription>
                  Upload your practical file (PDF, DOC, DOCX - Max 10MB)
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!canUpload ? (
                  <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-center">
                    <CheckCircle className="h-8 w-8 text-success" />
                    <p className="font-medium">Submission Under Review</p>
                    <p className="text-sm text-muted-foreground">
                      Your latest submission is being reviewed. You can re-upload if it gets rejected.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="file">Choose File</Label>
                      <Input
                        ref={fileInputRef}
                        id="file"
                        type="file"
                        accept=".pdf,.doc,.docx"
                        onChange={handleFileChange}
                      />
                    </div>

                    {selectedFile && (
                      <div className="flex items-center gap-2 rounded-lg border p-3">
                        <FileText className="h-5 w-5 text-muted-foreground" />
                        <span className="flex-1 truncate text-sm">{selectedFile.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {(selectedFile.size / 1024).toFixed(1)} KB
                        </span>
                      </div>
                    )}

                    {error && (
                      <div className="flex items-center gap-2 text-sm text-destructive">
                        <AlertCircle className="h-4 w-4" />
                        {error}
                      </div>
                    )}

                    {success && (
                      <div className="flex items-center gap-2 text-sm text-success">
                        <CheckCircle className="h-4 w-4" />
                        {success}
                      </div>
                    )}

                    <Button
                      onClick={handleUpload}
                      disabled={!selectedFile || isUploading}
                    >
                      {isUploading ? (
                        <>
                          <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Upload className="mr-2 h-4 w-4" />
                          {latestSubmission?.status === "rejected" ? "Re-upload" : "Submit"}
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Submission History */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Submission History
              </CardTitle>
              <CardDescription>
                Your previous submissions for this practical
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                </div>
              ) : submissions.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground">
                  No submissions yet. Upload your first practical above.
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {submissions.map((submission, index) => (
                    <div
                      key={submission._id}
                      className={`rounded-lg border p-4 ${index === 0 ? "border-primary/50 bg-primary/5" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">{submission.fileName}</span>
                            {index === 0 && (
                              <span className="rounded bg-primary/10 px-2 py-0.5 text-xs text-primary">
                                Latest
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-sm text-muted-foreground">
                            Submitted: {new Date(submission.submittedAt).toLocaleString()}
                          </p>
                        </div>
                        {getStatusBadge(submission.status)}
                      </div>

                      {submission.status === "rejected" && submission.rejectionReason && (
                        <div className="mt-3 rounded-lg bg-destructive/10 p-3">
                          <p className="text-sm font-medium text-destructive">
                            Rejection Reason:
                          </p>
                          <p className="mt-1 text-sm text-destructive/80">
                            {submission.rejectionReason}
                          </p>
                        </div>
                      )}

                      {submission.reviewedAt && (
                        <p className="mt-2 text-xs text-muted-foreground">
                          Reviewed: {new Date(submission.reviewedAt).toLocaleString()}
                        </p>
                      )}

                      <div className="mt-3">
                        <a
                          href={submission.fileData}
                          download={submission.fileName}
                          className="text-sm text-primary hover:underline"
                        >
                          Download File
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
