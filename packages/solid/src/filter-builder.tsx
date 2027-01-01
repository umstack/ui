import { createEffect, createMemo, createSignal, createUniqueId, flush, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { FilterBuilderController, FilterBuilderState } from '@umstack/core'
import type { FilterBuilderOptions, FilterGroup } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/filter-builder'

export {
  addFilterGroup,
  addFilterRule,
  countFilterRules,
  createFilterGroup,
  createFilterPredicate,
  createFilterRule,
  evaluateFilterGroup,
  formatFilterSummary,
  parseFilterGroup,
  removeFilterNode,
  serializeFilterGroup,
  updateFilterCombinator,
  updateFilterRule,
  validateFilterGroup,
} from '@umstack/core'
export type {
  FilterBuilderLabels,
  FilterCombinator,
  FilterFieldDefinition,
  FilterFieldOption,
  FilterFieldType,
  FilterGroup,
  FilterNode,
  FilterOperator,
  FilterRule,
} from '@umstack/core'

export interface FilterBuilderProps
  extends Omit<FilterBuilderOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: FilterGroup) => void
  class?: JSX.HTMLAttributes<HTMLDivElement>['class']
  ref?: (el: HTMLDivElement) => void
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
}

export function FilterBuilder(props: FilterBuilderProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-filter-builder`
  const readOptions = (): FilterBuilderOptions => ({
    fields: props.fields,
    value: props.value,
    defaultValue: props.defaultValue,
    maxDepth: props.maxDepth,
    allowGroups: props.allowGroups,
    required: props.required,
    disabled: props.disabled,
    readOnly: props.readOnly,
    label: props.label,
    description: props.description,
    errorMessage: props.errorMessage,
    validationBehavior: props.validationBehavior,
    labels: props.labels,
    i18n: i18n(),
    ariaLabel: props['aria-label'],
    ariaLabelledby: props['aria-labelledby'],
    ariaDescribedby: props['aria-describedby'],
  })
  const state = untrack(() => new FilterBuilderState(id, readOptions()))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined
  let controller: FilterBuilderController | undefined

  const view = createMemo(() => {
    version()
    state.sync(readOptions())
    return state.view
  })

  createEffect(view, () => { controller?.sync() })
  // Solid forbids flush() inside effects, where the picker connects. It renders those changes by itself.
  let connecting = true
  onSettled(() => {
    const current = controller = new FilterBuilderController(root!, state, {
      onValueChange: group => props.onValueChange?.(group),
      render: () => {
        setVersion(v => v + 1)
        if (!connecting) flush()
      },
    })
    untrack(() => current.connect())
    connecting = false
    return () => {
      current.disconnect()
      controller = undefined
    }
  })

  return (
    <div
      ref={node => {
        root = node
        untrack(() => props.ref?.(node))
      }}
      class={['filter-builder', props.class]}
      role="group"
      aria-label={view().groupLabel}
      aria-labelledby={view().groupLabelledby}
      aria-describedby={view().describedBy}
      data-disabled={props.disabled ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <span id={`${id}-label`} class="filter-builder-label">{props.label}</span>
      </Show>
      <div class="filter-builder-body" />
      <input
        type="text"
        class="filter-builder-value"
        name={props.name}
        value={view().serialized}
        disabled={props.disabled}
        required={view().behavior === 'native' && props.required}
        tabindex={-1}
        aria-hidden="true"
        autocomplete="off"
      />
      <Show when={props.description}>
        <p id={`${id}-description`} class="filter-builder-description">{props.description}</p>
      </Show>
      <p id={`${id}-error`} class="filter-builder-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      <p class="filter-builder-status" role="status">{view().status}</p>
    </div>
  )
}
