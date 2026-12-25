import { on } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { Button } from '@umstack/remix/button'
import { DateInput } from '@umstack/remix/date-input'
import { Input } from '@umstack/remix/input'
import { Stepper, StepperItem } from '@umstack/remix/stepper'
import '@umstack/core/css'

export function CourseEnrollment(handle: Handle) {
  let student = ''
  let startDate = '2026-09-01'

  return () => (
    <section>
      <Stepper activeStep="student">
        <StepperItem value="student" title="Student details" />
        <StepperItem value="date" title="Start date" />
      </Stepper>
      <form mix={[on('submit', (event) => { event.preventDefault(); handle.update() })]}>
        <Input
          setup={{ type: 'text' }}
          name="student"
          label="Student full name"
          value={student}
          onValueChange={(value) => { student = value; handle.update() }}
        />
        <DateInput
          name="startDate"
          label="Start date"
          value={startDate}
          onValueChange={(value) => { startDate = value; handle.update() }}
        />
        <Button setup={{ type: 'submit', color: 'primary' }}>Complete enrollment</Button>
      </form>
    </section>
  )
}
