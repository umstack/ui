'use client'

import { useState, type FormEvent } from 'react'
import type { SelectOption } from '@umstack/core'
import { Alert } from '@umstack/react/alert'
import { Button } from '@umstack/react/button'
import { Card, CardBody, CardFooter, CardHeader } from '@umstack/react/card'
import { Checkbox } from '@umstack/react/checkbox'
import { Input } from '@umstack/react/input'
import { Select } from '@umstack/react/select'

export interface EnrollmentFormProps {
  courses: SelectOption[]
}

export function EnrollmentForm({ courses }: EnrollmentFormProps) {
  const [studentName, setStudentName] = useState('')
  const [course, setCourse] = useState(courses[0]?.value ?? '')
  const [accepted, setAccepted] = useState(false)
  const [error, setError] = useState<string | undefined>(undefined)
  const [submitted, setSubmitted] = useState<string | null>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!studentName.trim()) {
      setError('Enter your full name to enroll.')
      setSubmitted(null)
      return
    }
    if (!accepted) {
      setError('Confirm the attendance policy before submitting.')
      setSubmitted(null)
      return
    }
    setError(undefined)
    setSubmitted(`${studentName.trim()} enrolled in ${course}.`)
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Card>
        <CardHeader>
          <h2 style={{ margin: 0, fontSize: '1rem' }}>Interactive Client Island</h2>
        </CardHeader>
        <CardBody>
          <div style={{ display: 'grid', gap: '1rem' }}>
            <Input
              name="studentName"
              label="Full name"
              placeholder="Olena Koval"
              value={studentName}
              onValueChange={setStudentName}
              errorMessage={error && !studentName.trim() ? error : undefined}
              required
            />
            <Select
              name="course"
              label="Course"
              options={courses}
              value={course}
              onSelectionChange={(value) => setCourse(value)}
              required
            />
            <Checkbox name="accepted" checked={accepted} onValueChange={setAccepted} required>
              I agree to the syllabus attendance policy
            </Checkbox>
            {error && studentName.trim() ? <Alert color="danger" title={error} /> : null}
            {submitted ? <Alert color="success" title={submitted} /> : null}
          </div>
        </CardBody>
        <CardFooter>
          <Button type="submit" color="primary">
            Submit enrollment
          </Button>
        </CardFooter>
      </Card>
    </form>
  )
}
