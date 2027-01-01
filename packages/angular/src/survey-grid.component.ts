import '@umstack/core/css/survey-grid'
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
import { cls, connectSurveyGrid, SurveyGridState, syncSurveyGrid } from '@umstack/core'
import type {
  SurveyGridLabels,
  SurveyGridOptions,
  SurveyQuestion,
  SurveyScaleOption,
  ValidationBehavior,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { SurveyGridLabels, SurveyQuestion, SurveyScaleOption }

let nextSurveyGridId = 0

@Component({
  selector: 'um-survey-grid',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset
      #rootEl
      [class]="cls('survey-grid', class())"
      [attr.aria-label]="view().groupLabel ?? null"
      [attr.aria-labelledby]="view().groupLabelledby ?? null"
      [attr.aria-describedby]="view().describedBy ?? null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-readonly]="readOnly() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <legend [id]="id + '-label'" class="survey-grid-label">{{ label() }}</legend>
      }
      @if (description()) {
        <p [id]="id + '-description'" class="survey-grid-description">{{ description() }}</p>
      }
      <table class="survey-grid-table">
        <thead class="survey-grid-head">
          <tr>
            <th scope="col">{{ view().questionColumnLabel }}</th>
            @for (opt of view().scale; track opt.value) {
              <th scope="col">{{ opt.label }}</th>
            }
          </tr>
        </thead>
        <tbody class="survey-grid-body">
          @for (row of view().rows; track row.id) {
            <tr class="survey-grid-row" [attr.data-question-row]="row.id">
              <th scope="row" class="survey-grid-question">
                {{ row.label }}
                @if (row.description) {
                  <span class="survey-grid-question-desc">{{ row.description }}</span>
                }
              </th>
              @for (cell of row.cells; track cell.value) {
                <td class="survey-grid-cell">
                  <label [for]="cell.id" class="survey-grid-choice">
                    <input
                      [id]="cell.id"
                      type="radio"
                      [attr.name]="cell.inputName"
                      [value]="cell.value"
                      class="survey-grid-radio"
                      [attr.data-question-id]="cell.questionId"
                      [checked]="cell.checked"
                      [disabled]="cell.disabled"
                      [required]="view().behavior === 'native' && cell.required"
                      [attr.aria-label]="cell.ariaLabel"
                    />
                    <span class="survey-grid-mobile-label">{{ cell.scaleLabel }}</span>
                  </label>
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
      <p [id]="id + '-error'" class="survey-grid-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      <p class="survey-grid-status" role="status">{{ view().status }}</p>
    </fieldset>
  `,
})
export class UmSurveyGrid {
  readonly questions = input<readonly SurveyQuestion[]>([])
  readonly scale = input<readonly SurveyScaleOption[]>([])
  readonly value = input<Readonly<Record<string, string>> | undefined>(undefined)
  readonly defaultValue = input<Readonly<Record<string, string>> | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly labels = input<Partial<SurveyGridLabels> | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<Record<string, string>>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly id = `um-survey-grid-${++nextSurveyGridId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: SurveyGridState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: SurveyGridOptions = {
      questions: this.questions(),
      scale: this.scale(),
      value: this.value(),
      defaultValue: this.defaultValue(),
      name: this.name(),
      labels: this.labels(),
      i18n: this.i18n(),
      required: this.required(),
      disabled: this.disabled(),
      readOnly: this.readOnly(),
      label: this.label(),
      ariaLabel: this.ariaLabel(),
      ariaLabelledby: this.ariaLabelledby(),
      ariaDescribedby: this.ariaDescribedby(),
      description: this.description(),
      errorMessage: this.errorMessage(),
      validationBehavior: this.validationBehavior(),
    }
    this.state ??= new SurveyGridState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncSurveyGrid(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectSurveyGrid(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
