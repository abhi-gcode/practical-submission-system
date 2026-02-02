"use client"

import React from "react"

import { useState, useEffect, useCallback } from "react"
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
import { Textarea } from "@/components/ui/textarea"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Users, LogOut, Plus, Eye, Trash2, BookOpen } from "lucide-react"

interface Practical {
  _id: string
  subjectName: string
  description: string
  class: string
  createdAt: string
}

export default function TeacherDashboard() {
  const { user, loading, logout } = useAuth()
  const router = useRouter()

  const [practicals, setPracticals] = useState<Practical[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const [formData, setFormData] = useState({
    subjectName: "",
    description: "",
  })

  const fetchPracticals = useCallback(async () => {
    try {
      const res = await fetch("/api/teacher/practicals")
      const data = await res.json()
      if (res.ok) {
        setPracticals(data.practicals)
      }
    } catch {
      console.error("Failed to fetch practicals")
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!loading) {
      if (!user || user.role !== "teacher") {
        router.push("/login?role=teacher")
      } else {
        fetchPracticals()
      }
    }
  }, [user, loading, router, fetchPracticals])

  const handleCreatePractical = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccess("")
    setIsCreating(true)

    try {
      const res = await fetch("/api/teacher/practicals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error)
        return
      }

      setPracticals([data.practical, ...practicals])
      setFormData({ subjectName: "", description: "" })
      setSuccess("Practical created successfully!")
    } catch {
      setError("Failed to create practical")
    } finally {
      setIsCreating(false)
    }
  }

  const handleDeletePractical = async (id: string) => {
    try {
      const res = await fetch(`/api/teacher/practicals?id=${id}`, {
        method: "DELETE",
      })

      if (res.ok) {
        setPracticals(practicals.filter((p) => p._id !== id))
        setSuccess("Practical deleted successfully!")
      } else {
        const data = await res.json()
        setError(data.error)
      }
    } catch {
      setError("Failed to delete practical")
    }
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
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10">
              <Users className="h-5 w-5 text-accent" />
            </div>
            <div>
              <h1 className="font-semibold">Teacher Dashboard</h1>
              <p className="text-sm text-muted-foreground">
                {user.name} - Class: {user.class}
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={logout}>
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </Button>
        </div>
      </header>

      <main className="container mx-auto p-4">
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Create Practical Form */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5" />
                Create Practical
              </CardTitle>
              <CardDescription>
                Create a new practical submission for {user.class} class
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreatePractical} className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="subjectName">Subject Name</Label>
                  <Input
                    id="subjectName"
                    type="text"
                    placeholder="e.g., Data Structures"
                    value={formData.subjectName}
                    onChange={(e) =>
                      setFormData({ ...formData, subjectName: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe the practical assignment..."
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    rows={4}
                    required
                  />
                </div>

                {error && (
                  <p className="text-sm text-destructive">{error}</p>
                )}
                {success && (
                  <p className="text-sm text-success">{success}</p>
                )}

                <Button type="submit" disabled={isCreating}>
                  {isCreating ? "Creating..." : "Create Practical"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Practicals List */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                Your Practicals
              </CardTitle>
              <CardDescription>
                Manage practicals for {user.class} class ({practicals.length} total)
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                </div>
              ) : practicals.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground">
                  No practicals created yet. Use the form to create one.
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {practicals.map((practical) => (
                    <div
                      key={practical._id}
                      className="flex items-center justify-between rounded-lg border p-4"
                    >
                      <div className="flex-1">
                        <h3 className="font-medium">{practical.subjectName}</h3>
                        <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                          {practical.description}
                        </p>
                        <p className="mt-2 text-xs text-muted-foreground">
                          Created: {new Date(practical.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="ml-4 flex items-center gap-2">
                        <Link href={`/teacher/submissions/${practical._id}`}>
                          <Button variant="outline" size="sm">
                            <Eye className="mr-2 h-4 w-4" />
                            View Submissions
                          </Button>
                        </Link>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="sm">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Practical</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete &quot;{practical.subjectName}&quot;?
                                This will also delete all submissions. This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDeletePractical(practical._id)}
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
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
