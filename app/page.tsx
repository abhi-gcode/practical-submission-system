"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useAuth } from "@/contexts/auth-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { GraduationCap, Users, Shield } from "lucide-react"

export default function HomePage() {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && user) {
      // Redirect to appropriate dashboard
      switch (user.role) {
        case "admin":
          router.push("/admin")
          break
        case "teacher":
          router.push("/teacher")
          break
        case "student":
          router.push("/student")
          break
      }
    }
  }, [user, loading, router])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  if (user) {
    return null
  }

  return (
    <main className="flex min-h-screen flex-col">
      <header className="border-b bg-card">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-8 w-8 text-primary" />
            <span className="text-xl font-bold">Practical Submission System</span>
          </div>
        </div>
      </header>

      <div className="flex flex-1 flex-col items-center justify-center gap-8 p-4">
        <div className="text-center">
          <h1 className="text-4xl font-bold tracking-tight text-balance">
            Online Practical Submission Portal
          </h1>
          <p className="mt-4 text-lg text-muted-foreground text-pretty max-w-2xl">
            Submit your practicals online, get feedback from teachers, and track your submission status all in one place.
          </p>
        </div>

        <div className="grid w-full max-w-4xl gap-4 sm:grid-cols-3">
          <Card className="transition-shadow hover:shadow-md">
            <CardHeader>
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <Shield className="h-6 w-6 text-primary" />
              </div>
              <CardTitle className="mt-4">Admin</CardTitle>
              <CardDescription>
                Manage teachers and system settings
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/login?role=admin">
                <Button className="w-full">Admin Login</Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="transition-shadow hover:shadow-md">
            <CardHeader>
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent/10">
                <Users className="h-6 w-6 text-accent" />
              </div>
              <CardTitle className="mt-4">Teacher</CardTitle>
              <CardDescription>
                Create practicals and review submissions
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/login?role=teacher">
                <Button variant="outline" className="w-full bg-transparent">Teacher Login</Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="transition-shadow hover:shadow-md">
            <CardHeader>
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-success/10">
                <GraduationCap className="h-6 w-6 text-success" />
              </div>
              <CardTitle className="mt-4">Student</CardTitle>
              <CardDescription>
                Submit practicals and track status
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-2">
                <Link href="/login?role=student">
                  <Button variant="secondary" className="w-full">Student Login</Button>
                </Link>
                <Link href="/register">
                  <Button variant="ghost" className="w-full">Register</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <footer className="border-t bg-card py-6">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          Practical Submission System - FY, SY, TY Classes
        </div>
      </footer>
    </main>
  )
}
