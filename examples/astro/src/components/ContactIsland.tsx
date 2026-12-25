import { useState, type FormEvent } from 'react'
import { Alert } from '@umstack/react/alert'
import { Button } from '@umstack/react/button'
import { Input } from '@umstack/react/input'

export function ContactIsland() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('')
  const [error, setError] = useState<string | undefined>(undefined)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!email.includes('@')) {
      setError('Enter a valid email address.')
      setStatus('')
      return
    }
    setError(undefined)
    setStatus(`Subscribed ${email} to release notes.`)
  }

  return (
    <form onSubmit={onSubmit} noValidate style={{ display: 'grid', gap: '0.75rem' }}>
      <Input
        name="email"
        type="email"
        label="Release updates"
        placeholder="dev@example.com"
        value={email}
        onValueChange={setEmail}
        errorMessage={error}
        required
      />
      <Button type="submit" color="primary">
        Subscribe
      </Button>
      {status ? <Alert color="success" title={status} /> : null}
    </form>
  )
}
