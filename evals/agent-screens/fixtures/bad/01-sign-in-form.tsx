import { Alert } from '@umstack/react/alert'
import { Button } from '@umstack/react/button'
import { Checkbox } from '@umstack/react/checkbox'
import { Input } from '@umstack/react/input'

export function SignInForm() {
  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <Alert color="danger">Invalid login</Alert>
      <Input type="email" />
      <Input type="password" isRequired />
      <Checkbox />
      <Button variant="primary">Sign in</Button>
    </form>
  )
}
