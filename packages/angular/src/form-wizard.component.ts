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
import type { FormWizardDraft, FormWizardLabels, FormWizardOptions, FormWizardStep } from '@umstack/core'

export type { FormWizardDraft, FormWizardLabels, FormWizardStep }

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
      <div class="form-wizard-errors" role="alert" tabindex="-1" [hidden]="view().activeErrors.length === 0">
        @if (view().activeErrors.length > 0) {
          <p class="form-wizard-errors-title">{{ view().labels.stepErrorsHeading(view().activeErrors.length) }}</p>
          <ul class="form-wizard-errors-list">
            @for (msg of view().activeErrors; track $index) {
              <li>{{ msg }}</li>
            }
          </ul>
        }
      </div>
      <form class="form-wizard-form" novalidate>
        <div class="form-wizard-panels"><ng-content /></div>
        <div class="form-wizard-footer">
          <div class="form-wizard-actions-start">
            <button type="button" class="form-wizard-button" data-wizard-action="previous" [disabled]="!view().canPrevious">{{ view().labels.previous }}</button>
            @if (view().hasDraftKey) {
              <button type="button" class="form-wizard-button" data-wizard-action="save-draft" [disabled]="view().disabled || view().readOnly">{{ view().labels.saveDraft }}</button>
            }
            @if (view().draftSaved) {
              <span class="form-wizard-draft-note">{{ view().labels.draftSaved }}</span>
            }
          </div>
          <div class="form-wizard-actions-end">
            @if (!view().isLastStep) {
              <button type="button" class="form-wizard-button" data-wizard-action="next" data-primary="true" [disabled]="view().disabled">{{ view().labels.next }}</button>
            } @else {
              <button type="submit" class="form-wizard-button" data-primary="true" [disabled]="view().disabled || view().readOnly">{{ view().labels.submit }}</button>
            }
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
  readonly values = input<Readonly<Record<string, string>> | undefined>(undefined)
  readonly defaultValues = input<Readonly<Record<string, string>> | undefined>(undefined)
  readonly stepErrors = input<Readonly<Record<string, readonly string[]>> | undefined>(undefined)
  readonly validateStep = input<FormWizardOptions['validateStep']>(undefined)
  readonly linear = input<boolean | undefined>(true)
  readonly draftKey = input<string | undefined>(undefined)
  readonly draftStorage = input<FormWizardOptions['draftStorage']>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly labels = input<Partial<FormWizardLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly activeStepChange = output<string>()
  readonly valuesChange = output<Record<string, string>>()
  readonly complete = output<Record<string, string>>()
  readonly draftRestore = output<FormWizardDraft>()
  readonly draftDiscard = output<void>()

  protected readonly cls = cls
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
      disabled: this.disabled(),
      readOnly: this.readOnly(),
      label: this.label(),
      labels: this.labels(),
    }
    this.state ??= new FormWizardState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncFormWizard(this.rootEl().nativeElement, this.view()))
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
