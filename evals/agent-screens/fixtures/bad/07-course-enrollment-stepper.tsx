import { useState } from 'react'
import { Button } from '@umstack/remix/button'
import { Input } from '@umstack/remix/input'
import { Stepper } from '@umstack/remix/stepper'

export function CourseEnrollment() {
  const [name, setName] = useState('')
  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <Stepper current={1} />
      <Input type="text" value={name} onValueChange={setName} />
      <Button variant="solid" color="primary">Enroll</Button>
    </form>
  )
}
