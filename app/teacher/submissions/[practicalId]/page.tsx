"use client"

import { useState, useEffect, useCallback, use } from "react"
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
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ArrowLeft, FileText, CheckCircle, XCircle, Clock, Eye } from "lucide-react"

interface Submission {
  _id: string
  studentName: string
  studentRollNumber: string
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
}

export default function SubmissionsPage({
  params,
}: {
  params: Promise<{ practicalId: string }>
}) {
  const { practicalId } = use(params)
  const { user, loading } = useAuth()
  const router = useRouter()

  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [practical, setPractical] = useState<Practical | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null)
  const [reviewStatus, setReviewStatus] = useState<"approved" | "rejected" | null>(null)
  const [rejectionReason, setRejectionReason] = useState("")
  const [isReviewing, setIsReviewing] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)

  const fetchSubmissions = useCallback(async () => {
    try {
      const res = await fetch(`/api/teacher/submissions?practicalId=${practicalId}`)
      const data = await res.json()
      if (res.ok) {
        setSubmissions(data.submissions)
        setPractical(data.practical)
      }
    } catch {
      console.error("Failed to fetch submissions")
    } finally {
      setIsLoading(false)
    }
  }, [practicalId])

  useEffect(() => {
    if (!loading) {
      if (!user || user.role !== "teacher") {
        router.push("/login?role=teacher")
      } else {
        fetchSubmissions()
      }
    }
  }, [user, loading, router, fetchSubmissions])

  const handleReview = async () => {
    if (!selectedSubmission || !reviewStatus) return

    if (reviewStatus === "rejected" && !rejectionReason.trim()) {
      return
    }

    setIsReviewing(true)

    try {
      const res = await fetch("/api/teacher/submissions/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId: selectedSubmission._id,
          status: reviewStatus,
          rejectionReason: reviewStatus === "rejected" ? rejectionReason : undefined,
        }),
      })

      if (res.ok) {
        setSubmissions(
          submissions.map((s) =>
            s._id === selectedSubmission._id
              ? {
                  ...s,
                  status: reviewStatus,
                  rejectionReason: reviewStatus === "rejected" ? rejectionReason : undefined,
                  reviewedAt: new Date().toISOString(),
                }
              : s
          )
        )
        setSelectedSubmission(null)
        setReviewStatus(null)
        setRejectionReason("")
        setPreviewOpen(false)
      }
    } catch {
      console.error("Failed to review submission")
    } finally {
      setIsReviewing(false)
    }
  }

  const openPreview = (submission: Submission) => {
    setSelectedSubmission(submission)
    setReviewStatus(null)
    setRejectionReason("")
    setPreviewOpen(true)
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved":
        return <CheckCircle className="h-4 w-4 text-success" />
      case "rejected":
        return <XCircle className="h-4 w-4 text-destructive" />
      default:
        return <Clock className="h-4 w-4 text-warning" />
    }
  }

  const getStatusBadge = (status: string) => {
    const styles = {
      pending: "bg-warning/10 text-warning-foreground",
      approved: "bg-success/10 text-success",
      rejected: "bg-destructive/10 text-destructive",
    }
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${styles[status as keyof typeof styles]}`}
      >
        {getStatusIcon(status)}
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    )
  }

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
          <Link href="/teacher">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
          <div className="h-6 w-px bg-border" />
          <div>
            <h1 className="font-semibold">
              {practical?.subjectName || "Submissions"}
            </h1>
            <p className="text-sm text-muted-foreground">Review student submissions</p>
          </div>
        </div>
      </header>

      <main className="container mx-auto p-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Student Submissions
            </CardTitle>
            <CardDescription>
              {submissions.length} submission{submissions.length !== 1 ? "s" : ""} received
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
              </div>
            ) : submissions.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                No submissions received yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student Name</TableHead>
                      <TableHead>Roll Number</TableHead>
                      <TableHead>File Name</TableHead>
                      <TableHead>Submitted At</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {submissions.map((submission) => (
                      <TableRow key={submission._id}>
                        <TableCell className="font-medium">
                          {submission.studentName}
                        </TableCell>
                        <TableCell>{submission.studentRollNumber}</TableCell>
                        <TableCell>{submission.fileName}</TableCell>
                        <TableCell>
                          {new Date(submission.submittedAt).toLocaleString()}
                        </TableCell>
                        <TableCell>{getStatusBadge(submission.status)}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openPreview(submission)}
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            Review
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* Review Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Review Submission</DialogTitle>
            <DialogDescription>
              {selectedSubmission?.studentName} - {selectedSubmission?.fileName}
            </DialogDescription>
          </DialogHeader>

          {selectedSubmission && (
            <div className="flex flex-col gap-4">
              {/* File Preview */}
              <div className="rounded-lg border bg-muted/30 p-4">
                <h4 className="mb-2 font-medium">File Preview</h4>
                {selectedSubmission.fileType === "application/pdf" ? (
                  <iframe
                    src={selectedSubmission.fileData}
                    className="h-96 w-full rounded border"
                    title="PDF Preview"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2 py-8">
                    <FileText className="h-12 w-12 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      {selectedSubmission.fileName}
                    </p>
                    <a
                      href={selectedSubmission.fileData}
                      download={selectedSubmission.fileName}
                      className="text-primary hover:underline"
                    >
                      Download File
                    </a>
                  </div>
                )}
              </div>

              {/* Current Status */}
              {selectedSubmission.status !== "pending" && (
                <div className="rounded-lg border p-4">
                  <p className="text-sm">
                    <span className="font-medium">Current Status:</span>{" "}
                    {getStatusBadge(selectedSubmission.status)}
                  </p>
                  {selectedSubmission.rejectionReason && (
                    <p className="mt-2 text-sm">
                      <span className="font-medium">Rejection Reason:</span>{" "}
                      {selectedSubmission.rejectionReason}
                    </p>
                  )}
                </div>
              )}

              {/* Review Actions */}
              <div className="flex flex-col gap-4">
                <div className="flex gap-4">
                  <Button
                    variant={reviewStatus === "approved" ? "default" : "outline"}
                    className={reviewStatus === "approved" ? "bg-success hover:bg-success/90" : ""}
                    onClick={() => setReviewStatus("approved")}
                  >
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Approve
                  </Button>
                  <Button
                    variant={reviewStatus === "rejected" ? "destructive" : "outline"}
                    onClick={() => setReviewStatus("rejected")}
                  >
                    <XCircle className="mr-2 h-4 w-4" />
                    Reject
                  </Button>
                </div>

                {reviewStatus === "rejected" && (
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="rejectionReason">Rejection Reason</Label>
                    <Textarea
                      id="rejectionReason"
                      placeholder="Explain why this submission is being rejected..."
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      rows={3}
                      required
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleReview}
              disabled={!reviewStatus || (reviewStatus === "rejected" && !rejectionReason.trim()) || isReviewing}
            >
              {isReviewing ? "Submitting..." : "Submit Review"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
