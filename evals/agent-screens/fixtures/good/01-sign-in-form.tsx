import { useState, type FormEvent } from 'react'
import { Alert } from '@umstack/react/alert'
import { Button } from '@umstack/react/button'
import { Checkbox } from '@umstack/react/checkbox'
import { Input } from '@umstack/react/input'
import '@umstack/core/css'

export function SignInForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [error, setError] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!email.includes('@')) setError('Enter a valid email address.')
  }

  return (
    <form onSubmit={handleSubmit}>
      {error ? <Alert color="danger" variant="flat" title="Sign in failed">{error}</Alert> : null}
      <Input name="email" type="email" label="Work email" value={email} onValueChange={setEmail} required />
      <Input name="password" type="password" label="Password" value={password} onValueChange={setPassword} required />
      <Checkbox name="remember" checked={remember} onValueChange={setRemember}>Remember me</Checkbox>
      <Button type="submit" color="primary" variant="solid">Sign in</Button>
    </form>
  )
}
