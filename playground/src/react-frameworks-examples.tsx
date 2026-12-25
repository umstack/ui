/** @jsxImportSource react */
import { useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import type { SelectOption } from '@umstack/core'
import { Alert } from '@umstack/react/alert'
import { Button } from '@umstack/react/button'
import { Card, CardBody, CardFooter, CardHeader } from '@umstack/react/card'
import { Checkbox } from '@umstack/react/checkbox'
import { Input } from '@umstack/react/input'
import { Select } from '@umstack/react/select'
import { getLocale } from './i18n'

const coursesEn: SelectOption[] = [
  { value: 'cs-101', label: 'CS 101 — Distributed Systems' },
  { value: 'se-204', label: 'SE 204 — Accessible Interfaces' },
  { value: 'ai-310', label: 'AI 310 — Applied Machine Learning' },
]

const coursesUk: SelectOption[] = [
  { value: 'cs-101', label: 'CS 101 — Розподілені системи' },
  { value: 'se-204', label: 'SE 204 — Доступні інтерфейси' },
  { value: 'ai-310', label: 'AI 310 — Прикладне машинне навчання' },
]

function NextjsDemo() {
  const uk = getLocale() === 'uk'
  const courses = uk ? coursesUk : coursesEn
  const [studentName, setStudentName] = useState('')
  const [course, setCourse] = useState('cs-101')
  const [accepted, setAccepted] = useState(false)
  const [error, setError] = useState<string | undefined>(undefined)
  const [submitted, setSubmitted] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!studentName.trim()) {
      setError(uk ? 'Введіть повне імʼя для запису.' : 'Enter your full name to enroll.')
      setSubmitted('')
      return
    }
    if (!accepted) {
      setError(uk ? 'Підтвердіть правила відвідування.' : 'Confirm the attendance policy before submitting.')
      setSubmitted('')
      return
    }
    setError(undefined)
    setSubmitted(
      uk
        ? `${studentName.trim()} записано на курс ${course}.`
        : `${studentName.trim()} enrolled in ${course}.`,
    )
  }

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <section className="card" data-radius="lg">
        <div className="card-header">
          <strong>{uk ? 'Серверний компонент (0 КБ клієнтського JS)' : 'Server Component (0 kB client JS)'}</strong>
        </div>
        <div className="card-body">
          <p style={{ margin: 0 }}>
            {uk
              ? 'Осінь 2026 · 24 вільних місця — стилізовано класами @umstack/core без хуків.'
              : 'Autumn 2026 · 24 open seats — styled with @umstack/core classes and zero client hooks.'}
          </p>
        </div>
      </section>

      <form onSubmit={handleSubmit} noValidate>
        <Card>
          <CardHeader>
            <strong>{uk ? 'Клієнтський острів (\'use client\') · @umstack/react' : 'Client Island (\'use client\') · @umstack/react'}</strong>
          </CardHeader>
          <CardBody>
            <div style={{ display: 'grid', gap: '0.875rem' }}>
              <Input
                name="nextjsStudent"
                label={uk ? 'Повне імʼя' : 'Full name'}
                placeholder={uk ? 'Олена Коваль' : 'Olena Koval'}
                value={studentName}
                onValueChange={setStudentName}
                errorMessage={error && !studentName.trim() ? error : undefined}
                required
              />
              <Select
                name="nextjsCourse"
                label={uk ? 'Курс' : 'Course'}
                options={courses}
                value={course}
                onSelectionChange={(value) => setCourse(value)}
                required
              />
              <Checkbox name="nextjsAccepted" checked={accepted} onValueChange={setAccepted} required>
                {uk ? 'Погоджуюсь із правилами курсу' : 'I agree to the syllabus attendance policy'}
              </Checkbox>
              {error && studentName.trim() ? <Alert color="danger" title={error} /> : null}
              {submitted ? <Alert color="success" title={submitted} /> : null}
            </div>
          </CardBody>
          <CardFooter>
            <Button type="submit" color="primary">
              {uk ? 'Записатися' : 'Submit enrollment'}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  )
}

function AstroIslandDemo() {
  const uk = getLocale() === 'uk'
  const [hydrated, setHydrated] = useState(true)
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | undefined>(undefined)
  const [status, setStatus] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!email.includes('@')) {
      setError(uk ? 'Введіть коректну електронну адресу.' : 'Enter a valid email address.')
      setStatus('')
      return
    }
    setError(undefined)
    setStatus(uk ? `Підписку оформлено для ${email}.` : `Subscribed ${email} to release notes.`)
  }

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
        <span>{uk ? 'React-острів (client:visible)' : 'React Island (client:visible)'}</span>
        <Button size="sm" variant="bordered" onClick={() => setHydrated((prev) => !prev)}>
          {hydrated
            ? (uk ? 'Показати стан до гідратації' : 'Simulate pre-hydration')
            : (uk ? 'Гідратувати острів' : 'Hydrate island')}
        </Button>
      </div>
      <form onSubmit={handleSubmit} noValidate style={{ display: 'grid', gap: '0.75rem' }}>
        <Input
          name="astroEmail"
          type="email"
          label={uk ? 'Новини релізів' : 'Release updates'}
          placeholder="dev@example.com"
          value={email}
          disabled={!hydrated}
          onValueChange={setEmail}
          errorMessage={error}
          required
        />
        <Button type="submit" color="primary" disabled={!hydrated}>
          {uk ? 'Підписатися' : 'Subscribe'}
        </Button>
        {status ? <Alert color="success" title={status} /> : null}
      </form>
    </div>
  )
}

function TanStackFormDemo() {
  const uk = getLocale() === 'uk'
  const roles: SelectOption[] = uk
    ? [
        { value: 'student', label: 'Студент' },
        { value: 'lecturer', label: 'Викладач' },
        { value: 'admin', label: 'Адміністратор' },
      ]
    : [
        { value: 'student', label: 'Student' },
        { value: 'lecturer', label: 'Lecturer' },
        { value: 'admin', label: 'Administrator' },
      ]

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('student')
  const [accepted, setAccepted] = useState(false)
  const [submittedOnce, setSubmittedOnce] = useState(false)
  const [touched, setTouched] = useState({ fullName: false, email: false, accepted: false })
  const [saved, setSaved] = useState('')

  const errors = {
    fullName: fullName.trim().length < 2
      ? (uk ? 'Введіть щонайменше 2 символи.' : 'Enter at least 2 characters.')
      : undefined,
    email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ? (uk ? 'Введіть коректний email.' : 'Enter a valid email address.')
      : undefined,
    accepted: !accepted
      ? (uk ? 'Прийміть умови, щоб продовжити.' : 'Accept the terms to continue.')
      : undefined,
  }

  const showNameError = (submittedOnce || touched.fullName) ? errors.fullName : undefined
  const showEmailError = (submittedOnce || touched.email) ? errors.email : undefined
  const showTermsError = (submittedOnce || touched.accepted) ? errors.accepted : undefined

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmittedOnce(true)
    setTouched({ fullName: true, email: true, accepted: true })
    if (errors.fullName || errors.email || errors.accepted) {
      setSaved('')
      return
    }
    setSaved(
      uk
        ? `Збережено: ${fullName.trim()} (${email.trim()}, ${role})`
        : `Saved: ${fullName.trim()} (${email.trim()}, ${role})`,
    )
  }

  function handleReset() {
    setFullName('')
    setEmail('')
    setRole('student')
    setAccepted(false)
    setSubmittedOnce(false)
    setTouched({ fullName: false, email: false, accepted: false })
    setSaved('')
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Card>
        <CardHeader>
          <strong>
            {uk
              ? 'Життєвий цикл TanStack Form v1 (revalidateLogic: submit -> change)'
              : 'TanStack Form v1 Lifecycle (revalidateLogic: submit -> change)'}
          </strong>
        </CardHeader>
        <CardBody>
          <div style={{ display: 'grid', gap: '0.875rem' }}>
            <Input
              name="tsFullName"
              label={uk ? 'Повне імʼя' : 'Full name'}
              placeholder={uk ? 'Олена Коваль' : 'Olena Koval'}
              value={fullName}
              onBlur={() => setTouched((prev) => ({ ...prev, fullName: true }))}
              onValueChange={setFullName}
              validationState={showNameError ? 'invalid' : undefined}
              errorMessage={showNameError}
              required
            />
            <Input
              name="tsEmail"
              type="email"
              label="Email"
              placeholder="olena@example.ua"
              value={email}
              onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
              onValueChange={setEmail}
              validationState={showEmailError ? 'invalid' : undefined}
              errorMessage={showEmailError}
              required
            />
            <Select
              name="tsRole"
              label={uk ? 'Роль' : 'Role'}
              options={roles}
              value={role}
              onSelectionChange={(value) => setRole(value)}
              required
            />
            <Checkbox
              name="tsAccepted"
              checked={accepted}
              onValueChange={(next) => {
                setAccepted(next)
                setTouched((prev) => ({ ...prev, accepted: true }))
              }}
              required
            >
              {uk ? 'Погоджуюсь з умовами облікового запису' : 'I accept the account terms'}
            </Checkbox>
            {showTermsError ? <Alert color="danger" title={showTermsError} /> : null}
            {saved ? <Alert color="success" title={saved} /> : null}
          </div>
        </CardBody>
        <CardFooter>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Button type="submit" color="primary">
              {uk ? 'Зберегти' : 'Save account'}
            </Button>
            <Button type="button" variant="bordered" onClick={handleReset}>
              {uk ? 'Скинути' : 'Reset'}
            </Button>
          </div>
        </CardFooter>
      </Card>
    </form>
  )
}

export function mountReactFrameworkDemo(
  container: HTMLElement,
  kind: 'nextjs' | 'astro-island' | 'tanstack-form',
): () => void {
  const root = createRoot(container)
  if (kind === 'nextjs') root.render(<NextjsDemo />)
  else if (kind === 'astro-island') root.render(<AstroIslandDemo />)
  else root.render(<TanStackFormDemo />)
  return () => root.unmount()
}
