import { useState } from 'react'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { z } from 'zod'
import type { SelectOption } from '@umstack/core'
import { Alert } from '@umstack/react/alert'
import { Button } from '@umstack/react/button'
import { Card, CardBody, CardFooter, CardHeader } from '@umstack/react/card'
import { Checkbox } from '@umstack/react/checkbox'
import { Input } from '@umstack/react/input'
import { Select } from '@umstack/react/select'

// TanStack Form v1 supports Standard Schema directly — no @tanstack/zod-form-adapter required.
export const registrationSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter at least 2 characters.'),
  email: z.email('Enter a valid email address.'),
  role: z.enum(['student', 'lecturer', 'admin']),
  accepted: z.boolean().refine(value => value, 'Accept the terms to continue.'),
})

export type RegistrationValues = z.infer<typeof registrationSchema>

const roleOptions: SelectOption[] = [
  { value: 'student', label: 'Student' },
  { value: 'lecturer', label: 'Lecturer' },
  { value: 'admin', label: 'Administrator' },
]

function firstError(errors: readonly unknown[]): string | undefined {
  for (const error of errors) {
    if (typeof error === 'string' && error.trim()) return error
    if (error && typeof error === 'object' && 'message' in error && typeof (error as { message: unknown }).message === 'string') {
      return (error as { message: string }).message
    }
  }
  return undefined
}

export function TanStackRegistrationForm({ onSaved }: { onSaved?: (values: RegistrationValues) => void }) {
  const [submitted, setSubmitted] = useState<RegistrationValues | null>(null)

  const form = useForm({
    defaultValues: {
      fullName: '',
      email: '',
      role: 'student' as RegistrationValues['role'],
      accepted: false,
    },
    validationLogic: revalidateLogic({
      mode: 'submit',
      modeAfterSubmission: 'change',
    }),
    validators: {
      onDynamic: registrationSchema,
    },
    onSubmit: async ({ value }) => {
      setSubmitted(value)
      onSaved?.(value)
    },
  })

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <Card>
        <CardHeader>
          <h1 style={{ margin: 0, fontSize: '1.25rem' }}>umstack + TanStack Form v1</h1>
        </CardHeader>
        <CardBody>
          <div style={{ display: 'grid', gap: '1rem' }}>
            <form.Field name="fullName">
              {(field) => {
                const error = field.state.meta.isTouched ? firstError(field.state.meta.errors) : undefined
                return (
                  <Input
                    name={field.name}
                    label="Full name"
                    placeholder="Olena Koval"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onValueChange={field.handleChange}
                    validationState={error ? 'invalid' : undefined}
                    errorMessage={error}
                    required
                  />
                )
              }}
            </form.Field>

            <form.Field name="email">
              {(field) => {
                const error = field.state.meta.isTouched ? firstError(field.state.meta.errors) : undefined
                return (
                  <Input
                    name={field.name}
                    type="email"
                    label="Email"
                    placeholder="olena@example.ua"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onValueChange={field.handleChange}
                    validationState={error ? 'invalid' : undefined}
                    errorMessage={error}
                    required
                  />
                )
              }}
            </form.Field>

            <form.Field name="role">
              {(field) => (
                <Select
                  name={field.name}
                  label="Role"
                  options={roleOptions}
                  value={field.state.value}
                  onSelectionChange={(value) => field.handleChange(value as RegistrationValues['role'])}
                  required
                />
              )}
            </form.Field>

            <form.Field name="accepted">
              {(field) => {
                const error = field.state.meta.isTouched ? firstError(field.state.meta.errors) : undefined
                return (
                  <div style={{ display: 'grid', gap: '0.5rem' }}>
                    <Checkbox
                      name={field.name}
                      checked={field.state.value}
                      onValueChange={field.handleChange}
                      required
                    >
                      I accept the account terms
                    </Checkbox>
                    {error ? <Alert color="danger" title={error} /> : null}
                  </div>
                )
              }}
            </form.Field>

            {submitted ? (
              <Alert color="success" title={`Saved ${submitted.fullName} (${submitted.email})`} />
            ) : null}
          </div>
        </CardBody>
        <CardFooter>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting] as const}>
              {([canSubmit, isSubmitting]) => (
                <Button type="submit" color="primary" disabled={!canSubmit} loading={isSubmitting}>
                  Save account
                </Button>
              )}
            </form.Subscribe>
            <Button
              type="button"
              variant="bordered"
              onClick={() => {
                form.reset()
                setSubmitted(null)
              }}
            >
              Reset
            </Button>
          </div>
        </CardFooter>
      </Card>
    </form>
  )
}
