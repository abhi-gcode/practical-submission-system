"use client"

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
import { GraduationCap, LogOut, Eye, BookOpen } from "lucide-react"

interface Practical {
  _id: string
  subjectName: string
  description: string
  teacherName: string
  class: string
  createdAt: string
}

export default function StudentDashboard() {
  const { user, loading, logout } = useAuth()
  const router = useRouter()

  const [practicals, setPracticals] = useState<Practical[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const fetchPracticals = useCallback(async () => {
    try {
      const res = await fetch("/api/student/practicals")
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
      if (!user || user.role !== "student") {
        router.push("/login?role=student")
      } else {
        fetchPracticals()
      }
    }
  }, [user, loading, router, fetchPracticals])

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
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10">
              <GraduationCap className="h-5 w-5 text-success" />
            </div>
            <div>
              <h1 className="font-semibold">Student Dashboard</h1>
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
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              Available Practicals
            </CardTitle>
            <CardDescription>
              Practicals assigned to {user.class} class ({practicals.length} total)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
              </div>
            ) : practicals.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                No practicals available for your class yet.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {practicals.map((practical) => (
                  <Card key={practical._id} className="flex flex-col">
                    <CardHeader className="flex-1">
                      <CardTitle className="text-lg">{practical.subjectName}</CardTitle>
                      <CardDescription className="line-clamp-3">
                        {practical.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="mb-4 text-sm text-muted-foreground">
                        <p>Teacher: {practical.teacherName}</p>
                        <p>Posted: {new Date(practical.createdAt).toLocaleDateString()}</p>
                      </div>
                      <Link href={`/student/practical/${practical._id}`}>
                        <Button className="w-full">
                          <Eye className="mr-2 h-4 w-4" />
                          View Practical
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
