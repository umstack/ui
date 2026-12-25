import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { ValidationBehavior } from './types.js'

export interface CascadingSelectOption {
  value: string
  label: string
  disabled?: boolean
  children?: readonly CascadingSelectOption[]
}

export interface CascadingSelectLevel {
  id: string
  label: string
  name?: string
  placeholder?: string
  options?: readonly CascadingSelectOption[]
  loadOptions?: (
    parentValues: readonly string[],
    signal: AbortSignal,
  ) => Promise<readonly CascadingSelectOption[]> | readonly CascadingSelectOption[]
  required?: boolean
}

export interface CascadingSelectLabels {
  group: string
  placeholder: string
  loading: string
  loadError: string
  retry: string
  empty: string
  loaded: string
  required: string
}

export interface CascadingSelectOptions {
  levels: readonly CascadingSelectLevel[]
  value?: readonly string[]
  defaultValue?: readonly string[]
  name?: string
  loadLevel?: (
    levelIndex: number,
    parentValues: readonly string[],
    signal: AbortSignal,
  ) => Promise<readonly CascadingSelectOption[]> | readonly CascadingSelectOption[]
  labels?: Partial<CascadingSelectLabels>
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

export type CascadingLevelStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface CascadingSelectLevelView {
  index: number
  id: string
  selectId: string
  name: string | undefined
  label: string
  placeholder: string
  value: string
  options: readonly CascadingSelectOption[]
  status: CascadingLevelStatus
  error: string
  disabled: boolean
  selectDisabled: boolean
  required: boolean
  busy: boolean
  retryLabel: string
  emptyText: string
}

export interface CascadingSelectView {
  levels: CascadingSelectLevelView[]
  values: string[]
  groupLabel: string | undefined
  groupLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  behavior: ValidationBehavior
  locked: boolean
  status: string
}

const defaultLabels: CascadingSelectLabels = {
  group: 'Cascading selection',
  placeholder: 'Choose {label}',
  loading: 'Loading {label}…',
  loadError: 'Could not load {label}.',
  retry: 'Retry loading {label}',
  empty: 'No options available',
  loaded: '{count} options available for {label}.',
  required: 'Choose a value for every required level.',
}

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => values[name] ?? placeholder)
}

interface LevelRuntime {
  options: readonly CascadingSelectOption[]
  status: CascadingLevelStatus
  error: string
  generation: number
  abort?: AbortController
}

/** Multi-level cascading select state with async loading, retry, and stale-response cancellation. */
export class CascadingSelectState {
  noValidate = false
  private options: CascadingSelectOptions
  private readonly id: string
  private internalValues: string[]
  private runtime: LevelRuntime[] = []
  private statusText = ''
  private touched = false
  private disposed = false
  private onAsyncUpdate?: () => void

  constructor(id: string, options: CascadingSelectOptions) {
    this.id = id
    this.options = options
    this.internalValues = this.normalizeValues(options.defaultValue)
    this.ensureRuntime()
    this.seedStaticOptions()
  }

  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): CascadingSelectLabels { return { ...defaultLabels, ...this.options.labels } }

  get values(): string[] {
    const raw = this.options.value !== undefined ? this.options.value : this.internalValues
    return this.normalizeValues(raw)
  }

  setAsyncListener(listener: (() => void) | undefined): void {
    this.onAsyncUpdate = listener
    if (listener) this.disposed = false
  }

  sync(options: CascadingSelectOptions): void {
    this.options = options
    this.ensureRuntime()
    this.seedStaticOptions()
  }

  setValues(values: readonly string[]): void {
    this.internalValues = this.normalizeValues(values)
    this.seedStaticOptions()
  }

  /** Selects a value at `levelIndex`, clears deeper levels, and loads `levelIndex + 1`. */
  select(levelIndex: number, value: string): { changed: boolean; value: string[] } {
    const levels = this.options.levels
    if (this.locked || levelIndex < 0 || levelIndex >= levels.length) {
      return { changed: false, value: this.values }
    }
    const current = this.values
    if (current[levelIndex] === value) {
      return { changed: false, value: current }
    }
    const next = [...current]
    next[levelIndex] = value
    for (let i = levelIndex + 1; i < levels.length; i++) {
      next[i] = ''
      this.abortLevel(i)
      const rt = this.runtime[i]!
      rt.options = []
      rt.status = 'idle'
      rt.error = ''
    }

    if (this.options.value === undefined) {
      this.internalValues = next
    }

    if (value && levelIndex + 1 < levels.length) {
      this.loadNextLevel(levelIndex + 1, next.slice(0, levelIndex + 1))
    }

    return { changed: true, value: next }
  }

  /** Retries loading `levelIndex` using the current parent selections. */
  retry(levelIndex: number): void {
    if (this.locked || levelIndex <= 0 || levelIndex >= this.options.levels.length) return
    const parents = this.values.slice(0, levelIndex)
    if (parents.some(val => !val)) return
    this.loadNextLevel(levelIndex, parents)
  }

  /** Loads any initial async child levels needed for default/controlled parent selections. */
  bootstrap(): void {
    const vals = this.values
    for (let i = 0; i < this.options.levels.length - 1; i++) {
      if (!vals[i]) break
      const childRt = this.runtime[i + 1]!
      if (childRt.status === 'idle' && childRt.options.length === 0) {
        this.loadNextLevel(i + 1, vals.slice(0, i + 1))
      }
    }
  }

  showValidation(): void {
    this.touched = true
  }

  reset(): void {
    for (let i = 0; i < this.runtime.length; i++) {
      this.abortLevel(i)
      if (i > 0) {
        this.runtime[i]!.options = []
        this.runtime[i]!.status = 'idle'
        this.runtime[i]!.error = ''
      }
    }
    this.internalValues = this.normalizeValues(this.options.defaultValue)
    this.statusText = ''
    this.touched = false
    this.seedStaticOptions()
    this.bootstrap()
  }

  dispose(): void {
    this.disposed = true
    for (let i = 0; i < this.runtime.length; i++) this.abortLevel(i)
  }

  get view(): CascadingSelectView {
    const {
      levels, name, label, ariaLabel, ariaLabelledby, ariaDescribedby,
      description, errorMessage, required, disabled, readOnly,
    } = this.options
    const labels = this.labels
    const values = this.values
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')

    const levelViews: CascadingSelectLevelView[] = levels.map((level, index) => {
      const rt = this.runtime[index]!
      const parentMissing = index > 0 && !values[index - 1]
      const isLoading = rt.status === 'loading'
      const isError = rt.status === 'error'
      const isEmptyReady = rt.status === 'ready' && rt.options.length === 0
      const levelDisabled = !!disabled || parentMissing || isLoading || (index > 0 && isError)
      const selectDisabled = levelDisabled || !!readOnly
      const levelRequired = level.required ?? !!required
      const fieldName = level.name ?? (name ? `${name}[${level.id}]` : level.id)
      const placeholder = isLoading
        ? fill(labels.loading, { label: level.label })
        : (level.placeholder ?? fill(labels.placeholder, { label: level.label }))

      return {
        index,
        id: level.id,
        selectId: `${this.id}-level-${index}`,
        name: fieldName,
        label: level.label,
        placeholder,
        value: values[index] ?? '',
        options: rt.options,
        status: rt.status,
        error: rt.error,
        disabled: levelDisabled,
        selectDisabled,
        required: levelRequired && !levelDisabled && !isEmptyReady,
        busy: isLoading,
        retryLabel: fill(labels.retry, { label: level.label }),
        emptyText: labels.empty,
      }
    })

    const hasMissingRequired = !this.locked && levelViews.some(lvl => lvl.required && !lvl.value)
    const levelError = levelViews.find(lvl => lvl.error)?.error ?? ''
    const validation = levelError || (this.touched || behavior === 'aria' ? (hasMissingRequired ? labels.required : '') : '')
    const error = errorMessage || validation

    return {
      levels: levelViews,
      values,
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
      status: this.statusText,
    }
  }

  private normalizeValues(raw: readonly string[] | undefined): string[] {
    return this.options.levels.map((_, index) => raw?.[index] ?? '')
  }

  private ensureRuntime(): void {
    const count = this.options.levels.length
    while (this.runtime.length < count) {
      this.runtime.push({ options: [], status: 'idle', error: '', generation: 0 })
    }
    if (this.runtime.length > count) {
      for (let i = count; i < this.runtime.length; i++) this.abortLevel(i)
      this.runtime.length = count
    }
  }

  private seedStaticOptions(): void {
    const levels = this.options.levels
    const values = this.values
    if (levels.length === 0) return
    const first = levels[0]!
    if (first.options) {
      this.runtime[0]!.options = first.options
      this.runtime[0]!.status = 'ready'
    }
    for (let i = 1; i < levels.length; i++) {
      const level = levels[i]!
      const rt = this.runtime[i]!
      const parentVal = values[i - 1]
      if (!parentVal) {
        if (rt.status !== 'idle') {
          this.abortLevel(i)
          rt.options = []
          rt.status = 'idle'
          rt.error = ''
        }
        continue
      }
      const parentOption = this.runtime[i - 1]!.options.find(opt => opt.value === parentVal)
      if (parentOption?.children) {
        rt.options = parentOption.children
        rt.status = 'ready'
        rt.error = ''
      } else if (level.options && rt.status === 'idle') {
        rt.options = level.options
        rt.status = 'ready'
        rt.error = ''
      }
    }
  }

  private abortLevel(index: number): void {
    const rt = this.runtime[index]
    if (!rt) return
    rt.generation++
    rt.abort?.abort()
    rt.abort = undefined
  }

  private loadNextLevel(levelIndex: number, parentValues: readonly string[]): void {
    const level = this.options.levels[levelIndex]
    const rt = this.runtime[levelIndex]
    if (!level || !rt) return

    // Check static nested children on the parent option first
    const parentVal = parentValues[levelIndex - 1]
    const parentOption = this.runtime[levelIndex - 1]?.options.find(opt => opt.value === parentVal)
    if (parentOption?.children) {
      this.abortLevel(levelIndex)
      rt.options = parentOption.children
      rt.status = 'ready'
      rt.error = ''
      this.statusText = fill(this.labels.loaded, { count: String(rt.options.length), label: level.label })
      return
    }

    const loader = level.loadOptions
      ? (signal: AbortSignal) => level.loadOptions!(parentValues, signal)
      : this.options.loadLevel
        ? (signal: AbortSignal) => this.options.loadLevel!(levelIndex, parentValues, signal)
        : undefined

    if (!loader) {
      if (level.options) {
        rt.options = level.options
        rt.status = 'ready'
        rt.error = ''
      }
      return
    }

    this.abortLevel(levelIndex)
    const generation = rt.generation
    const controller = new AbortController()
    rt.abort = controller
    rt.status = 'loading'
    rt.error = ''
    rt.options = []
    this.statusText = fill(this.labels.loading, { label: level.label })

    let result: Promise<readonly CascadingSelectOption[]> | readonly CascadingSelectOption[]
    try {
      result = loader(controller.signal)
    } catch (err) {
      this.handleLoadFailure(levelIndex, generation, level.label, err)
      return
    }

    if (!result || typeof (result as Promise<unknown>).then !== 'function') {
      this.handleLoadSuccess(levelIndex, generation, level.label, result as readonly CascadingSelectOption[])
      return
    }

    void (result as Promise<readonly CascadingSelectOption[]>).then(
      loaded => {
        this.handleLoadSuccess(levelIndex, generation, level.label, loaded)
        if (!this.disposed && rt.generation === generation) this.onAsyncUpdate?.()
      },
      err => {
        this.handleLoadFailure(levelIndex, generation, level.label, err)
        if (!this.disposed && rt.generation === generation) this.onAsyncUpdate?.()
      },
    )
  }

  private handleLoadSuccess(
    levelIndex: number,
    generation: number,
    levelLabel: string,
    loaded: readonly CascadingSelectOption[],
  ): void {
    const rt = this.runtime[levelIndex]
    if (this.disposed || !rt || rt.generation !== generation) return
    rt.abort = undefined
    rt.options = loaded
    rt.status = 'ready'
    rt.error = ''
    this.statusText = loaded.length > 0
      ? fill(this.labels.loaded, { count: String(loaded.length), label: levelLabel })
      : this.labels.empty
  }

  private handleLoadFailure(levelIndex: number, generation: number, levelLabel: string, err: unknown): void {
    const rt = this.runtime[levelIndex]
    if (this.disposed || !rt || rt.generation !== generation) return
    rt.abort = undefined
    rt.status = 'error'
    rt.options = []
    const message = err instanceof Error && err.message.trim()
      ? err.message
      : fill(this.labels.loadError, { label: levelLabel })
    rt.error = message
    this.statusText = message
  }
}

/** Syncs native select values after render. */
export function syncCascadingSelect(root: HTMLElement, view: CascadingSelectView): void {
  const selects = root.querySelectorAll<HTMLSelectElement>('.cascading-select-control')
  for (const select of selects) {
    const index = Number(select.dataset.levelIndex)
    const level = view.levels[index]
    if (!level) continue
    if (select.value !== level.value) select.value = level.value
  }
}

export interface CascadingSelectBinding {
  onValueChange(value: string[]): void
  render(): void
}

/** Connects DOM events inside `root` to `CascadingSelectState`. Returns cleanup. */
export function connectCascadingSelect(
  root: HTMLElement,
  state: CascadingSelectState,
  binding: CascadingSelectBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events

  const finish = (change?: { changed: boolean; value: string[] }) => {
    syncCascadingSelect(root, state.view)
    if (change?.changed) binding.onValueChange(change.value)
    binding.render()
  }

  state.setAsyncListener(() => finish())
  state.bootstrap()

  root.addEventListener('change', event => {
    const target = event.target
    if (!(target instanceof HTMLSelectElement) || !target.classList.contains('cascading-select-control')) return
    const index = Number(target.dataset.levelIndex)
    if (!Number.isInteger(index)) return
    finish(state.select(index, target.value))
  }, { signal })

  root.addEventListener('click', event => {
    const retry = event.target instanceof Element
      ? event.target.closest<HTMLButtonElement>('[data-cascade-retry]')
      : null
    if (!retry || !root.contains(retry) || retry.disabled) return
    const index = Number(retry.dataset.cascadeRetry)
    if (!Number.isInteger(index)) return
    state.retry(index)
    finish()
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

  syncCascadingSelect(root, state.view)
  return () => {
    events.abort()
    state.setAsyncListener(undefined)
    state.dispose()
  }
}
