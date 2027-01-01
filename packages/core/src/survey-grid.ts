import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import type { ValidationBehavior } from './types.js'

export interface SurveyScaleOption {
  value: string
  label: string
}

export interface SurveyQuestion {
  id: string
  label: string
  description?: string
  disabled?: boolean
}

export interface SurveyGridLabels {
  group: string
  questionColumn: string
  /** `{questions}` lists the questions without an answer. */
  required: string
  answered: string
}

export interface SurveyGridOptions {
  questions: readonly SurveyQuestion[]
  scale: readonly SurveyScaleOption[]
  value?: Readonly<Record<string, string>>
  defaultValue?: Readonly<Record<string, string>>
  name?: string
  labels?: Partial<SurveyGridLabels>
  /** Texts of the page's locale provider. `labels` and the text props win over it. */
  i18n?: I18nContextValue
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
  label?: string
  ariaLabel?: string
  ariaLabelledby?: string
  ariaDescribedby?: string
  description?: string
  errorMessage?: string
  validationBehavior?: ValidationBehavior
}

export interface SurveyGridCellView {
  id: string
  questionId: string
  value: string
  scaleLabel: string
  ariaLabel: string
  inputName: string
  checked: boolean
  disabled: boolean
  required: boolean
}

export interface SurveyGridRowView {
  id: string
  label: string
  description: string | undefined
  disabled: boolean
  cells: SurveyGridCellView[]
}

export interface SurveyGridView {
  scale: readonly SurveyScaleOption[]
  rows: SurveyGridRowView[]
  values: Record<string, string>
  questionColumnLabel: string
  groupLabel: string | undefined
  groupLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  behavior: ValidationBehavior
  locked: boolean
  status: string
}

const surveyGridLabels = /* @__PURE__ */ labelTable<SurveyGridLabels>(({ t }) => ({
  group: t('surveyGrid.group', 'Survey questions'),
  questionColumn: t('surveyGrid.questionColumn', 'Question'),
  required: t('surveyGrid.required', 'Answer every question. Still missing: {questions}.'),
  answered: t('surveyGrid.answered', '{question}: {choice}.'),
}))

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => values[name] ?? placeholder)
}

/** One shared scale for many questions, built on native radio buttons and responsive for phones. */
export class SurveyGridState {
  noValidate = false
  private options: SurveyGridOptions
  private readonly id: string
  /** Kept as given: the questions and the scale may arrive later. */
  private internalValues: Readonly<Record<string, string>>
  private status = ''
  private touched = false

  constructor(id: string, options: SurveyGridOptions) {
    this.id = id
    this.options = options
    this.internalValues = options.defaultValue ?? {}
  }

  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): SurveyGridLabels { return surveyGridLabels(this.options.labels, this.options.i18n) }

  get values(): Record<string, string> {
    const raw = this.options.value !== undefined ? this.options.value : this.internalValues
    return this.normalize(raw)
  }

  sync(options: SurveyGridOptions): void {
    this.options = options
  }

  setValues(values: Readonly<Record<string, string>>): void {
    this.internalValues = values
  }

  answer(questionId: string, scaleValue: string): { changed: boolean; value: Record<string, string> } {
    const question = this.options.questions.find(q => q.id === questionId)
    const choice = this.options.scale.find(s => s.value === scaleValue)
    if (this.locked || !question || question.disabled || !choice) {
      return { changed: false, value: this.values }
    }
    const current = this.values
    if (current[questionId] === scaleValue) {
      return { changed: false, value: current }
    }
    const next = { ...current, [questionId]: scaleValue }
    if (this.options.value === undefined) this.internalValues = next
    this.status = fill(this.labels.answered, { question: question.label, choice: choice.label })
    return { changed: true, value: next }
  }

  showValidation(): void {
    this.touched = true
  }

  reset(): void {
    this.internalValues = this.options.defaultValue ?? {}
    this.status = ''
    this.touched = false
  }

  get view(): SurveyGridView {
    const {
      questions, scale, name, label, ariaLabel, ariaLabelledby, ariaDescribedby,
      description, errorMessage, required, disabled,
    } = this.options
    const labels = this.labels
    const values = this.values
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')

    const rows: SurveyGridRowView[] = questions.map((q, rowIndex) => {
      const rowDisabled = !!disabled || !!q.disabled
      const inputName = name ? `${name}[${q.id}]` : `${this.id}-${q.id}`
      return {
        id: q.id,
        label: q.label,
        description: q.description,
        disabled: rowDisabled,
        cells: scale.map((opt, colIndex) => ({
          id: `${this.id}-q${rowIndex}-s${colIndex}`,
          questionId: q.id,
          value: opt.value,
          scaleLabel: opt.label,
          ariaLabel: `${q.label}: ${opt.label}`,
          inputName,
          checked: values[q.id] === opt.value,
          disabled: rowDisabled,
          required: !!required && !this.locked && !rowDisabled,
        })),
      }
    })

    const missing = required && !this.locked ? rows.filter(row => !row.disabled && !values[row.id]) : []
    const problem = missing.length ? fill(labels.required, { questions: missing.map(row => row.label).join('; ') }) : ''
    const error = errorMessage || (this.touched || behavior === 'aria' ? problem : '')

    return {
      scale,
      rows,
      values,
      questionColumnLabel: labels.questionColumn,
      groupLabel: ariaLabel || (!label && !ariaLabelledby ? labels.group : undefined),
      groupLabelledby: ariaLabelledby || (label && !ariaLabel ? `${this.id}-label` : undefined),
      describedBy: mergeAriaIds(
        ariaDescribedby,
        description ? `${this.id}-description` : undefined,
        error ? `${this.id}-error` : undefined,
      ),
      error,
      behavior,
      locked: this.locked,
      status: this.status,
    }
  }

  private normalize(raw: Readonly<Record<string, string>> | undefined): Record<string, string> {
    const validScale = new Set(this.options.scale.map(s => s.value))
    const out: Record<string, string> = {}
    if (!raw) return out
    for (const q of this.options.questions) {
      const val = raw[q.id]
      if (val !== undefined && validScale.has(val)) out[q.id] = val
    }
    return out
  }
}

let pendingClicks: WeakSet<HTMLElement> | undefined

export function syncSurveyGrid(root: HTMLElement, view: SurveyGridView): void {
  if (pendingClicks?.has(root)) return
  const inputs = root.querySelectorAll<HTMLInputElement>('.survey-grid-radio')
  for (const input of inputs) {
    const qid = input.dataset.questionId
    if (!qid) continue
    const shouldCheck = view.values[qid] === input.value
    if (input.checked !== shouldCheck) input.checked = shouldCheck
  }
}

export interface SurveyGridBinding {
  onValueChange(value: Record<string, string>): void
  render(): void
}

export function connectSurveyGrid(
  root: HTMLElement,
  state: SurveyGridState,
  binding: SurveyGridBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events

  const finish = (change?: { changed: boolean; value: Record<string, string> }) => {
    syncSurveyGrid(root, state.view)
    if (change?.changed) binding.onValueChange(change.value)
    binding.render()
  }

  root.addEventListener('click', event => {
    const input = event.target instanceof HTMLInputElement && event.target.classList.contains('survey-grid-radio')
      ? event.target
      : null
    if (!input) return
    if (state.view.locked) {
      event.preventDefault()
      return
    }
    ;(pendingClicks ??= new WeakSet()).add(root)
    queueMicrotask(() => pendingClicks?.delete(root))
  }, { signal })

  root.addEventListener('change', event => {
    const target = event.target
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('survey-grid-radio')) return
    pendingClicks?.delete(root)
    const qid = target.dataset.questionId
    if (!qid || !target.checked) return
    finish(state.answer(qid, target.value))
  }, { signal })

  connectFieldLifecycle(root, signal, {
    leave: () => {
      state.showValidation()
      finish()
    },
    invalid: () => {
      state.showValidation()
      finish()
    },
    reset: () => {
      state.reset()
      finish()
    },
    noValidateChange: noValidate => {
      if (state.noValidate === noValidate) return
      state.noValidate = noValidate
      finish()
    },
  })

  syncSurveyGrid(root, state.view)
  return () => events.abort()
}
