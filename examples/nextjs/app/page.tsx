import { EnrollmentForm } from './components/EnrollmentForm'
import { CourseSummary } from './components/CourseSummary'

// A Server Component. It passes only plain data to the 'use client' form.
export default async function HomePage() {
  const courses = [
    { value: 'cs-101', label: 'CS 101 — Distributed Systems' },
    { value: 'se-204', label: 'SE 204 — Accessible Interfaces' },
    { value: 'ai-310', label: 'AI 310 — Applied Machine Learning' },
  ]

  return (
    <main style={{ display: 'grid', gap: '1.5rem', maxWidth: '42rem', margin: '2rem auto', padding: '0 1rem' }}>
      <CourseSummary semester="Autumn 2026" openSeats={24} />
      <EnrollmentForm courses={courses} />
    </main>
  )
}
