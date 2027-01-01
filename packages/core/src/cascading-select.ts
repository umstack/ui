import { mergeAriaIds } from './a11y.js'
import { connectFieldRender, fieldRendered, focusAfterRender } from './field-edit.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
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
  /** Shown when a stored choice is no longer offered. `{label}` names the level. */
  removed: string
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
  /** Said next to a loaded level that has nothing to choose from. */
  emptyText: string
  /** Submits the value while the select itself is disabled for another reason than `disabled`. */
  hiddenValue: string | undefined
  customValidity: string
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

const cascadingSelectLabels = /* @__PURE__ */ labelTable<CascadingSelectLabels>(({ t }) => ({
  group: t('cascadingSelect.group', 'Cascading selection'),
  placeholder: t('cascadingSelect.placeholder', 'Choose {label}'),
  loading: t('cascadingSelect.loading', 'Loading {label}…'),
  loadError: t('cascadingSelect.loadError', 'Could not load {label}. Try again.'),
  retry: t('cascadingSelect.retry', 'Retry loading {label}'),
  empty: t('cascadingSelect.empty', 'No options for {label}.'),
  loaded: t('cascadingSelect.loaded', '{count} options available for {label}.'),
  required: t('cascadingSelect.required', 'Choose a value for every required level.'),
  removed: t('cascadingSelect.removed', 'The saved choice for {label} is no longer available. Choose again.'),
}))

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => values[name] ?? placeholder)
}

interface LevelRuntime {
  options: readonly CascadingSelectOption[]
  status: CascadingLevelStatus
  /** The parent choices that `options` belong to. */
  parents: readonly string[] | undefined
  generation: number
  abort?: AbortController
}

const sameValues = (first: readonly string[], second: readonly string[]) =>
  first.length === second.length && first.every((value, index) => value === second[index])

const emptyLevel = (): LevelRuntime => ({ options: [], status: 'idle', parents: undefined, generation: 0 })

/**
 * Multi-level cascading select state with async loading, retry, and stale-response cancellation.
 * The options of a level always follow the accepted choices above it, whoever made them.
 */
export class CascadingSelectState {
  noValidate = false
  private options: CascadingSelectOptions
  private readonly id: string
  private internalValues: readonly string[]
  private runtime: LevelRuntime[] = []
  private statusText = ''
  private touched = false
  private onAsyncUpdate?: () => void
  /** Values the owner was told about because a stored choice disappeared. Told once, so a refusal does not loop. */
  private corrected: string[] | undefined
  /** Kept as a question to the labels, so that a new language changes the words of a message that is shown. */
  private problem: ((labels: CascadingSelectLabels) => string) | undefined

  constructor(id: string, options: CascadingSelectOptions) {
    this.id = id
    this.options = options
    this.internalValues = options.defaultValue ?? []
    this.resolveStatic()
  }

  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get notice(): string { return this.problem ? this.problem(this.labels) : '' }
  private get labels(): CascadingSelectLabels { return cascadingSelectLabels(this.options.labels, this.options.i18n) }

  get values(): string[] {
    const raw = this.options.value ?? this.internalValues
    return this.options.levels.map((_, index) => raw[index] ?? '')
  }

  setAsyncListener(listener: (() => void) | undefined): void { this.onAsyncUpdate = listener }

  sync(options: CascadingSelectOptions): void {
    this.options = options
    this.resolveStatic()
  }

  setValues(values: readonly string[]): void {
    this.internalValues = values
    this.problem = undefined
    this.resolveStatic()
  }

  /** Requests a value at `levelIndex` without the choices below it. A controlled owner decides whether anything changes. */
  select(levelIndex: number, value: string): { changed: boolean; value: string[] } {
    const current = this.values
    if (this.locked || current[levelIndex] === undefined || current[levelIndex] === value) {
      return { changed: false, value: current }
    }
    const next = current.map((item, index) => index < levelIndex ? item : index === levelIndex ? value : '')
    this.problem = undefined
    this.corrected = undefined
    if (this.options.value === undefined) {
      this.internalValues = next
      this.load()
    }
    return { changed: true, value: next }
  }

  /** Loads a failed level again. */
  retry(levelIndex: number): void {
    const level = this.runtime[levelIndex]
    if (this.locked || level?.status !== 'error') return
    this.clearLevel(level)
    this.load()
  }

  /**
   * Loads every level whose parents are chosen and whose options are missing or belong to other parents.
   * Never called while a framework renders: `connectCascadingSelect` runs it after each render.
   * Returns true when something changed on the screen.
   */
  load(): boolean {
    this.resolveStatic()
    const { levels } = this.options
    const { values } = this
    let changed = false
    for (const [index, level] of levels.entries()) {
      const parents = values.slice(0, index)
      if (parents.includes('')) break
      const runtime = this.runtime[index]!
      const loader = this.loaderOf(index)
      if (!loader || runtime.status !== 'idle') continue
      this.start(runtime, level, parents, loader)
      changed = true
    }
    return changed
  }

  /**
   * The choices without a stored one that its loaded level no longer offers. Returned once, for the owner.
   * A field that nobody may change keeps the stored value.
   */
  takeCorrection(): string[] | undefined {
    if (this.locked) return
    const { values } = this
    const lost = values.findIndex((value, index) => value && this.isMissing(index, value))
    if (lost < 0) return
    const next = values.map((value, index) => index < lost ? value : '')
    if (this.corrected && sameValues(this.corrected, next)) return
    this.corrected = next
    this.problem = labels => fill(labels.removed, { label: this.options.levels[lost]?.label ?? '' })
    if (this.options.value === undefined) {
      this.internalValues = next
      this.resolveStatic()
    }
    return next
  }

  private isMissing(index: number, value: string): boolean {
    const { status, options } = this.runtime[index]!
    // An empty static list has probably not arrived yet. Only a loader can say that there is really nothing.
    if (status !== 'ready' || (!options.length && !this.loaderOf(index))) return false
    return !options.some(option => option.value === value)
  }

  showValidation(): void {
    this.touched = true
  }

  reset(): void {
    this.internalValues = this.options.defaultValue ?? []
    this.statusText = ''
    this.problem = undefined
    this.corrected = undefined
    this.touched = false
    this.load()
  }

  /** Stops loading. A field that is connected again starts the interrupted levels from the beginning. */
  dispose(): void {
    for (const level of this.runtime) if (level.status === 'loading') this.clearLevel(level)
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
      const runtime = this.runtime[index]!
      const value = values[index]!
      const parentMissing = index > 0 && !values[index - 1]
      const busy = runtime.status === 'loading'
      const failed = runtime.status === 'error'
      const isEmpty = !runtime.options.length
        && (runtime.status === 'ready' || (runtime.status === 'idle' && !this.loaderOf(index)))
      const levelDisabled = !!disabled || parentMissing || busy || failed || isEmpty
      const place = { label: level.label }
      // A stored choice that cannot be shown by name is still shown, and still submitted.
      const unlisted = value && !runtime.options.some(option => option.value === value)
      return {
        index,
        id: level.id,
        selectId: `${this.id}-level-${index}`,
        name: level.name ?? (name ? `${name}[${level.id}]` : level.id),
        label: level.label,
        placeholder: busy ? fill(labels.loading, place) : level.placeholder ?? fill(labels.placeholder, place),
        value,
        options: unlisted ? [...runtime.options, { value, label: value }] : runtime.options,
        status: runtime.status,
        error: failed ? fill(labels.loadError, place) : '',
        disabled: levelDisabled,
        selectDisabled: levelDisabled || !!readOnly,
        required: (level.required ?? !!required) && !this.locked && !levelDisabled,
        busy,
        retryLabel: fill(labels.retry, place),
        emptyText: isEmpty ? fill(labels.empty, place) : '',
        hiddenValue: !disabled && !parentMissing && (levelDisabled || readOnly) ? value : undefined,
        customValidity: '',
      }
    })

    // A disabled select cannot stop the form, so the nearest usable one above speaks for a level that is not ready.
    const waiting = levels.findIndex((level, index) => !this.locked && (level.required ?? !!required) && !values[index]
      && (this.runtime[index]!.status === 'loading' || this.runtime[index]!.status === 'error'))
    const missing = !this.locked && (waiting >= 0 || levelViews.some(level => level.required && !level.value)) ? labels.required : ''
    if (waiting >= 0 && behavior === 'native') {
      const speaker = levelViews.slice(0, waiting).reverse().find(level => !level.selectDisabled)
      if (speaker) speaker.customValidity = levelViews[waiting]!.error || levelViews[waiting]!.placeholder
    }
    // The level itself shows its loading error, next to the retry button.
    const error = errorMessage || this.notice || (this.touched || behavior === 'aria' ? missing : '')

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

  private loaderOf(index: number) {
    const { levels, loadLevel } = this.options
    const { loadOptions, options } = levels[index]!
    if (loadOptions) return loadOptions
    if (!loadLevel || options) return
    return (parents: readonly string[], signal: AbortSignal) => loadLevel(index, parents, signal)
  }

  private clearLevel(level: LevelRuntime): void {
    level.generation++
    level.abort?.abort()
    level.abort = undefined
    level.options = []
    level.status = 'idle'
    level.parents = undefined
  }

  /** Brings every level in line with the choices above it, without loading anything. */
  private resolveStatic(): void {
    const { levels } = this.options
    while (this.runtime.length < levels.length) this.runtime.push(emptyLevel())
    for (const level of this.runtime.splice(levels.length)) this.clearLevel(level)
    const { values } = this
    for (const [index, level] of levels.entries()) {
      const runtime = this.runtime[index]!
      const parents = values.slice(0, index)
      const nested = this.runtime[index - 1]?.options.find(option => option.value === parents.at(-1))?.children
      const known = parents.includes('') ? undefined : nested ?? (level.loadOptions ? undefined : level.options)
      if (known) {
        if (runtime.status !== 'ready') this.clearLevel(runtime)
        runtime.options = known
        runtime.status = 'ready'
        runtime.parents = parents
      } else if (runtime.parents && !sameValues(runtime.parents, parents)) this.clearLevel(runtime)
    }
  }

  private start(
    runtime: LevelRuntime,
    level: CascadingSelectLevel,
    parents: readonly string[],
    loader: NonNullable<CascadingSelectLevel['loadOptions']>,
  ): void {
    this.clearLevel(runtime)
    const { generation } = runtime
    const abort = new AbortController()
    runtime.abort = abort
    runtime.status = 'loading'
    runtime.parents = parents
    this.statusText = fill(this.labels.loading, { label: level.label })
    const finish = (options: readonly CascadingSelectOption[] | undefined) => {
      // The parent changed meanwhile, or the field left the page.
      if (runtime.generation !== generation) return
      runtime.abort = undefined
      runtime.options = options ?? []
      runtime.status = options ? 'ready' : 'error'
      const place = { label: level.label }
      this.statusText = !options
        ? fill(this.labels.loadError, place)
        : fill(options.length ? this.labels.loaded : this.labels.empty, { ...place, count: String(options.length) })
      this.onAsyncUpdate?.()
    }
    let answer: ReturnType<typeof loader>
    try {
      answer = loader(parents, abort.signal)
    } catch (error) {
      answer = Promise.reject(error)
    }
    void Promise.resolve(answer).then(finish, () => finish(undefined))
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
    select.setCustomValidity(level.customValidity)
  }
  fieldRendered(root)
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

  let retried: number | undefined
  const returnFocus = () => {
    const level = retried === undefined ? undefined : state.view.levels[retried]
    if (!level || level.busy) return
    const index = retried!
    retried = undefined
    focusAfterRender(signal, () => {
      // The retry button had the focus and disappeared. Someone who went on elsewhere is left alone.
      if (document.activeElement && document.activeElement !== document.body) return
      return root.querySelector<HTMLElement>(level.error
        ? `[data-cascade-retry="${index}"]`
        : `.cascading-select-control[data-level-index="${index}"]:not(:disabled)`)
    })
  }
  state.setAsyncListener(() => {
    finish()
    returnFocus()
  })

  let checking = false
  // Rendering must stay free of side effects, so levels load and stale choices are reported right after it.
  const afterRender = () => {
    if (checking) return
    checking = true
    queueMicrotask(() => {
      checking = false
      if (signal.aborted) return
      const loading = state.load()
      const value = state.takeCorrection()
      if (value || loading) finish(value && { changed: true, value })
    })
  }
  connectFieldRender(root, signal, afterRender)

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
    retried = index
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
