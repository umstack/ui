/** @jsxImportSource react */
import { useState, type FormEvent } from 'react'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { createRoot } from 'react-dom/client'
import type { SelectOption } from '@umstack/core'
import { Alert } from '@umstack/react/alert'
import { Button } from '@umstack/react/button'
import { Card, CardBody, CardFooter, CardHeader } from '@umstack/react/card'
import { Checkbox } from '@umstack/react/checkbox'
import { Input } from '@umstack/react/input'
import { Select } from '@umstack/react/select'
import { z } from 'zod'
import { getContentLocale } from './i18n'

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
  const uk = getContentLocale() === 'uk'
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
      <Card>
        <CardHeader>
          <strong>{uk ? 'Серверний компонент у Next.js' : 'A Server Component in Next.js'}</strong>
        </CardHeader>
        <CardBody>
          <p style={{ margin: 0 }}>
            {uk
              ? 'Осінь 2026, 24 вільні місця. Next.js малює Card на сервері, і браузер не завантажує для неї код.'
              : 'Autumn 2026, 24 open seats. Next.js draws this Card on the server, and the browser downloads no code for it.'}
          </p>
        </CardBody>
      </Card>

      <form onSubmit={handleSubmit} noValidate>
        <Card>
          <CardHeader>
            <strong>{uk ? 'Клієнтський компонент (\'use client\')' : 'A Client Component (\'use client\')'}</strong>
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
  const uk = getContentLocale() === 'uk'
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
  const uk = getContentLocale() === 'uk'
  const [schema] = useState(() => z.object({
    fullName: z.string().trim().min(2, uk ? 'Введіть щонайменше 2 символи.' : 'Enter at least 2 characters.'),
    email: z.email(uk ? 'Введіть правильну адресу.' : 'Enter a valid email address.'),
    role: z.string(),
    accepted: z.boolean().refine(accepted => accepted, uk ? 'Погодьтеся з умовами, щоб продовжити.' : 'Accept the terms to continue.'),
  }))
  const roles: SelectOption[] = [
    { value: 'student', label: uk ? 'Студент' : 'Student' },
    { value: 'lecturer', label: uk ? 'Викладач' : 'Lecturer' },
    { value: 'admin', label: uk ? 'Адміністратор' : 'Administrator' },
  ]
  const [saved, setSaved] = useState('')

  const form = useForm({
    defaultValues: { fullName: '', email: '', role: 'student', accepted: false },
    validationLogic: revalidateLogic({ mode: 'submit', modeAfterSubmission: 'change' }),
    validators: { onDynamic: schema },
    onSubmit: ({ value }) => setSaved(`${uk ? 'Збережено' : 'Saved'}: ${value.fullName} (${value.email}, ${value.role})`),
  })

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        setSaved('')
        void form.handleSubmit()
      }}
    >
      <Card>
        <CardHeader>
          <strong>TanStack Form + Zod</strong>
        </CardHeader>
        <CardBody>
          <div style={{ display: 'grid', gap: '0.875rem' }}>
            <form.Field name="fullName">
              {field => (
                <Input
                  name={field.name}
                  label={uk ? 'Повне імʼя' : 'Full name'}
                  placeholder={uk ? 'Олена Коваль' : 'Olena Koval'}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onValueChange={field.handleChange}
                  errorMessage={field.state.meta.errors[0]?.message}
                  required
                />
              )}
            </form.Field>
            <form.Field name="email">
              {field => (
                <Input
                  name={field.name}
                  type="email"
                  label={uk ? 'Електронна пошта' : 'Email'}
                  placeholder="olena@example.ua"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onValueChange={field.handleChange}
                  errorMessage={field.state.meta.errors[0]?.message}
                  required
                />
              )}
            </form.Field>
            <form.Field name="role">
              {field => (
                <Select
                  name={field.name}
                  label={uk ? 'Роль' : 'Role'}
                  options={roles}
                  value={field.state.value}
                  onSelectionChange={field.handleChange}
                />
              )}
            </form.Field>
            <form.Field name="accepted">
              {field => (
                <>
                  <Checkbox name={field.name} checked={field.state.value} onValueChange={field.handleChange} required>
                    {uk ? 'Погоджуюся з умовами' : 'I accept the account terms'}
                  </Checkbox>
                  {field.state.meta.errors[0] ? <Alert color="danger" title={field.state.meta.errors[0].message} /> : null}
                </>
              )}
            </form.Field>
            {saved ? <Alert color="success" title={saved} /> : null}
          </div>
        </CardBody>
        <CardFooter>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Button type="submit" color="primary">
              {uk ? 'Зберегти' : 'Save account'}
            </Button>
            <Button
              type="button"
              variant="bordered"
              onClick={() => {
                form.reset()
                setSaved('')
              }}
            >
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
