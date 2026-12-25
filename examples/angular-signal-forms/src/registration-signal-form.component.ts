import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import { email, form, FormField, minLength, required, submit } from '@angular/forms/signals'
import type { SelectOption } from '@umstack/core'
import { UmAlert } from '@umstack/angular/alert'
import { UmButton } from '@umstack/angular/button'
import { UmCard, UmCardBody, UmCardFooter, UmCardHeader } from '@umstack/angular/card'
import { UmSelect } from '@umstack/angular/select'
import { SignalUmCheckbox, SignalUmInput } from './signal-form-controls'

@Component({
  selector: 'app-registration-signal-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormField,
    SignalUmInput,
    SignalUmCheckbox,
    UmSelect,
    UmButton,
    UmAlert,
    UmCard,
    UmCardHeader,
    UmCardBody,
    UmCardFooter,
  ],
  template: `
    <form (submit)="onSubmit($event)" novalidate>
      <um-card>
        <um-card-header>
          <h1 style="margin: 0; font-size: 1.25rem;">umstack + Angular 22 Signal Forms</h1>
        </um-card-header>
        <um-card-body>
          <div style="display: grid; gap: 1rem;">
            <app-signal-input
              label="Full name"
              placeholder="Olena Koval"
              [formField]="registrationForm.fullName"
              [errorMessage]="firstError(registrationForm.fullName)"
            />

            <app-signal-input
              type="email"
              label="Email"
              placeholder="olena@example.ua"
              [formField]="registrationForm.email"
              [errorMessage]="firstError(registrationForm.email)"
            />

            <um-select
              name="department"
              label="Department"
              [options]="departments"
              [value]="registrationForm.department().value()"
              (selectionChange)="registrationForm.department().value.set($event.value)"
            />

            <app-signal-checkbox [formField]="registrationForm.accepted">
              I accept the registration policy
            </app-signal-checkbox>

            @if (firstError(registrationForm.accepted); as termsError) {
              <um-alert color="danger" [title]="termsError" />
            }

            @if (savedSummary(); as summary) {
              <um-alert color="success" [title]="summary" />
            }
          </div>
        </um-card-body>
        <um-card-footer>
          <div style="display: flex; gap: 0.75rem;">
            <um-btn type="submit" color="primary" [disabled]="registrationForm().submitting()">
              Submit
            </um-btn>
            <um-btn type="button" variant="bordered" (click)="resetForm()">
              Reset
            </um-btn>
          </div>
        </um-card-footer>
      </um-card>
    </form>
  `,
})
export class RegistrationSignalFormComponent {
  readonly departments: SelectOption[] = [
    { value: 'cs', label: 'Computer Science' },
    { value: 'math', label: 'Applied Mathematics' },
    { value: 'design', label: 'Interaction Design' },
  ]

  readonly model = signal({
    fullName: '',
    email: '',
    department: 'cs',
    accepted: false,
  })

  readonly registrationForm = form(this.model, (schema) => {
    required(schema.fullName, { message: 'Full name is required.' })
    minLength(schema.fullName, 2, { message: 'Enter at least 2 characters.' })
    required(schema.email, { message: 'Email address is required.' })
    email(schema.email, { message: 'Enter a valid email address.' })
    required(schema.accepted, { message: 'Accept the registration policy to continue.' })
  })

  readonly savedSummary = signal<string | null>(null)

  firstError(field: () => { touched(): boolean; errors(): readonly { message?: string }[] }): string | undefined {
    const state = field()
    if (!state.touched()) return undefined
    return state.errors()[0]?.message
  }

  async onSubmit(event: Event): Promise<void> {
    event.preventDefault()
    await submit(this.registrationForm, async (current) => {
      const value = current().value()
      this.savedSummary.set(`Saved ${value.fullName} (${value.email}, ${value.department}).`)
    })
  }

  resetForm(): void {
    this.model.set({ fullName: '', email: '', department: 'cs', accepted: false })
    this.savedSummary.set(null)
  }
}
