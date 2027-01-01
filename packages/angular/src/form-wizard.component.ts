import '@umstack/core/css/form-wizard'
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core'
import { cls, connectFormWizard, FormWizardState, syncFormWizard } from '@umstack/core'
import type { FormWizardDraft, FormWizardLabels, FormWizardOptions, FormWizardStep, FormWizardValues } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { FormWizardDraft, FormWizardLabels, FormWizardStep, FormWizardValues }

let nextFormWizardId = 0

@Component({
  selector: 'um-form-wizard',
  standalone: true,
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #rootEl
      [class]="cls('form-wizard', class())"
      role="group"
      [attr.aria-label]="view().label"
      [attr.data-disabled]="view().disabled ? 'true' : null"
    >
      @if (view().draftAvailable) {
        <div class="form-wizard-draft-banner" role="region" [attr.aria-label]="view().labels.draftAvailable">
          <p class="form-wizard-draft-text">{{ view().labels.draftAvailable }}</p>
          <div class="form-wizard-draft-actions">
            <button type="button" class="form-wizard-button" data-wizard-action="restore-draft" data-primary="true">{{ view().labels.restoreDraft }}</button>
            <button type="button" class="form-wizard-button" data-wizard-action="discard-draft">{{ view().labels.discardDraft }}</button>
          </div>
        </div>
      }
      <nav class="form-wizard-nav" [attr.aria-label]="view().labels.stepsNav">
        <ol class="form-wizard-steps">
          @for (step of view().steps; track step.id) {
            <li
              class="form-wizard-step"
              [attr.data-step-id]="step.id"
              [attr.data-current]="step.active ? 'true' : 'false'"
              [attr.data-completed]="step.completed ? 'true' : 'false'"
              [attr.data-error]="step.errorCount > 0 ? 'true' : 'false'"
            >
              <button
                [id]="step.buttonId"
                type="button"
                class="form-wizard-step-trigger"
                [attr.data-wizard-step-trigger]="step.id"
                [disabled]="step.disabled"
                [tabIndex]="step.tabIndex"
                [attr.aria-label]="step.ariaLabel"
                [attr.aria-controls]="step.panelId"
                [attr.aria-current]="step.active ? 'step' : null"
              >
                <span class="form-wizard-step-index" aria-hidden="true">{{ step.errorCount > 0 ? '!' : step.completed ? '✓' : step.index + 1 }}</span>
                <span class="form-wizard-step-meta">
                  <span class="form-wizard-step-title">{{ step.title }}</span>
                  @if (step.description || step.optional) {
                    <span class="form-wizard-step-desc">{{ step.description ?? view().labels.optional }}</span>
                  }
                  @if (step.errorCount > 0) {
                    <span class="form-wizard-step-badge">{{ view().labels.stepErrorBadge(step.errorCount) }}</span>
                  }
                </span>
              </button>
            </li>
          }
        </ol>
      </nav>
      <div class="form-wizard-errors" role="group" [attr.aria-labelledby]="view().errorsTitleId" tabindex="-1" [hidden]="view().activeErrors.length === 0">
        @if (view().activeErrors.length > 0) {
          <p [id]="view().errorsTitleId" class="form-wizard-errors-title">{{ view().labels.stepErrorsHeading(view().activeErrors.length) }}</p>
          <ul class="form-wizard-errors-list">
            @for (error of view().activeErrors; track error.id) {
              <li [id]="error.id">{{ error.message }}</li>
            }
          </ul>
        }
      </div>
      <form class="form-wizard-form" [attr.action]="view().action ?? null" [attr.method]="view().method" [attr.enctype]="view().encType ?? null">
        <fieldset class="form-wizard-panels" role="presentation" [disabled]="view().locked"><ng-content /></fieldset>
        <div class="form-wizard-footer">
          <div class="form-wizard-actions-start">
            <button type="button" class="form-wizard-button" data-wizard-action="previous" [disabled]="!view().canPrevious">{{ view().labels.previous }}</button>
            @if (view().hasDraftKey) {
              <button type="button" class="form-wizard-button" data-wizard-action="save-draft" [disabled]="view().disabled || view().readOnly">{{ view().labels.saveDraft }}</button>
            }
            @if (view().draftSaved) {
              <span class="form-wizard-draft-note">{{ view().labels.draftSaved }}</span>
              <button type="button" class="form-wizard-button" data-wizard-action="discard-draft">{{ view().labels.discardDraft }}</button>
            }
          </div>
          <div class="form-wizard-actions-end">
            <button
              type="submit"
              class="form-wizard-button"
              [attr.data-wizard-action]="view().isLastStep ? 'submit' : 'next'"
              data-primary="true"
              formnovalidate
              [disabled]="view().disabled || (view().isLastStep && view().readOnly)"
            >{{ view().isLastStep ? view().labels.submit : view().labels.next }}</button>
          </div>
        </div>
      </form>
      <p class="form-wizard-status" role="status">{{ view().status }}</p>
    </div>
  `,
})
export class UmFormWizard {
  readonly steps = input<readonly FormWizardStep[]>([])
  readonly activeStep = input<string | undefined>(undefined)
  readonly defaultActiveStep = input<string | undefined>(undefined)
  readonly values = input<Readonly<FormWizardValues> | undefined>(undefined)
  readonly defaultValues = input<Readonly<FormWizardValues> | undefined>(undefined)
  readonly stepErrors = input<Readonly<Record<string, readonly string[]>> | undefined>(undefined)
  readonly validateStep = input<FormWizardOptions['validateStep']>(undefined)
  readonly linear = input<boolean | undefined>(true)
  readonly draftKey = input<string | undefined>(undefined)
  readonly draftStorage = input<FormWizardOptions['draftStorage']>(undefined)
  readonly draftMaxAgeDays = input<number | undefined>(undefined)
  readonly draftExclude = input<readonly string[] | undefined>(undefined)
  readonly action = input<string | undefined>(undefined)
  readonly method = input<'get' | 'post' | undefined>(undefined)
  readonly encType = input<FormWizardOptions['encType']>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly labels = input<Partial<FormWizardLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly activeStepChange = output<string>()
  readonly valuesChange = output<FormWizardValues>()
  readonly complete = output<FormWizardValues>()
  readonly draftRestore = output<FormWizardDraft>()
  readonly draftDiscard = output<void>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly id = `um-form-wizard-${++nextFormWizardId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: FormWizardState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: FormWizardOptions = {
      steps: this.steps(),
      activeStep: this.activeStep(),
      defaultActiveStep: this.defaultActiveStep(),
      values: this.values(),
      defaultValues: this.defaultValues(),
      stepErrors: this.stepErrors(),
      validateStep: this.validateStep(),
      linear: this.linear(),
      draftKey: this.draftKey(),
      draftStorage: this.draftStorage(),
      draftMaxAgeDays: this.draftMaxAgeDays(),
      draftExclude: this.draftExclude(),
      action: this.action(),
      method: this.method(),
      encType: this.encType(),
      disabled: this.disabled(),
      readOnly: this.readOnly(),
      label: this.label(),
      labels: this.labels(),
      i18n: this.i18n(),
    }
    this.state ??= new FormWizardState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncFormWizard(this.rootEl().nativeElement, this.view(), this.state!))
    afterNextRender(() => {
      destroyRef.onDestroy(connectFormWizard(this.rootEl().nativeElement, this.state!, {
        onActiveStepChange: stepId => this.activeStepChange.emit(stepId),
        onValuesChange: values => this.valuesChange.emit(values),
        onComplete: values => this.complete.emit(values),
        onDraftRestore: draft => this.draftRestore.emit(draft),
        onDraftDiscard: () => this.draftDiscard.emit(),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
