import { FormWizard } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const steps = [
  { id: 'student', title: 'Student', description: 'Personal details' },
  { id: 'course', title: 'Course', description: 'Track and group' },
  { id: 'notes', title: 'Notes', optional: true },
]

export default {
  // Next on an empty step shows the problems.
  steps: [{ click: '[data-wizard-action="next"]' }],
  react: () => (
    <Pair>
      <FormWizard label="Registration" steps={steps}>
        <div data-wizard-step="student"><label>Full name <input name="fullName" required /></label></div>
        <div data-wizard-step="course"><label>Group <input name="group" required /></label></div>
        <div data-wizard-step="notes"><label>Notes <textarea name="notes" rows={2} /></label></div>
      </FormWizard>
    </Pair>
  ),
  web: pair(
    `<um-form-wizard label="Registration" steps='${JSON.stringify(steps)}'>
      <div data-wizard-step="student"><label>Full name <input name="fullName" required /></label></div>
      <div data-wizard-step="course"><label>Group <input name="group" required /></label></div>
      <div data-wizard-step="notes"><label>Notes <textarea name="notes" rows="2"></textarea></label></div>
    </um-form-wizard>`,
  ),
} satisfies Scene
