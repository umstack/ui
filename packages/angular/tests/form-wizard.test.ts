import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import type { FormWizardDraft, FormWizardValues } from '@umstack/core'
import { defaultWizardSteps, formWizardContract, type FormWizardContractProps } from '../../core/test-support/form-wizard-contract.js'
import { UmFormWizard } from '../dist/form-wizard.js'

class FormWizardHost {
  readonly props = signal<FormWizardContractProps>({ steps: defaultWizardSteps })
  readonly defaultSteps = defaultWizardSteps
  onActiveStepChange(stepId: string): void {
    this.props().onActiveStepChange?.(stepId)
  }
  onValuesChange(values: FormWizardValues): void {
    this.props().onValuesChange?.(values)
  }
  onComplete(values: FormWizardValues): void {
    this.props().onComplete?.(values)
  }
  onDraftRestore(draft: FormWizardDraft): void {
    this.props().onDraftRestore?.(draft)
  }
  onDraftDiscard(): void {
    this.props().onDraftDiscard?.()
  }
}
Component({
  standalone: true,
  imports: [UmFormWizard],
  template: `
    <um-form-wizard
      [steps]="props().steps ?? defaultSteps"
      [activeStep]="props().activeStep"
      [defaultActiveStep]="props().defaultActiveStep"
      [values]="props().values"
      [defaultValues]="props().defaultValues"
      [stepErrors]="props().stepErrors"
      [validateStep]="props().validateStep"
      [linear]="props().linear"
      [draftKey]="props().draftKey"
      [draftStorage]="props().draftStorage"
      [action]="props().action"
      [disabled]="props().disabled"
      [readOnly]="props().readOnly"
      [label]="props().label"
      [labels]="props().labels"
      (activeStepChange)="onActiveStepChange($event)"
      (valuesChange)="onValuesChange($event)"
      (complete)="onComplete($event)"
      (draftRestore)="onDraftRestore($event)"
      (draftDiscard)="onDraftDiscard()"
    >
      <div data-wizard-step="account"><label>Full name <input name="fullName" required /></label></div>
      <div data-wizard-step="details"><label>City <input name="city" required /></label></div>
    </um-form-wizard>
  `,
})(FormWizardHost)

formWizardContract('Angular', async (host, initial) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(FormWizardHost, { environmentInjector: app.injector, hostElement: host })
  ref.instance.props.set(initial)
  app.attachView(ref.hostView)
  const flush = async () => {
    app.tick()
    await Promise.resolve()
    app.tick()
  }
  return {
    async update(next) {
      ref.instance.props.set(next)
      await flush()
    },
    flush,
    destroy() {
      ref.destroy()
      app.destroy()
    },
  }
})
