import { EnrollmentForm } from './components/EnrollmentForm'
import { CourseSummary } from './components/CourseSummary'

// React Server Component (default in Next.js 16 App Router).
// Fetches or computes data on the server and passes plain props across the 'use client' boundary.
export default async function HomePage() {
  const courses = [
    { value: 'cs-101', label: 'CS 101 — Distributed Systems' },
    { value: 'se-204', label: 'SE 204 — Accessible Interfaces' },
    { value: 'ai-310', label: 'AI 310 — Applied Machine Learning' },
  ]

  return (
    <main style={{ maxWidth: '42rem', margin: '2rem auto', padding: '0 1rem' }}>
      <CourseSummary semester="Autumn 2026" openSeats={24} />
      <EnrollmentForm courses={courses} />
    </main>
  )
}
