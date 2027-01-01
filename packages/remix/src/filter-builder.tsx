import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, FilterBuilderController, FilterBuilderState } from '@umstack/core'
import type { AccessibilityProps, FilterBuilderOptions, FilterGroup, I18nContextValue } from '@umstack/core'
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
  extends AccessibilityProps, Omit<FilterBuilderOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: FilterGroup) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const toOptions = (props: FilterBuilderProps, contextI18n: I18nContextValue): FilterBuilderOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function FilterBuilder(handle: Handle<FilterBuilderProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-filter-builder`
  const state = new FilterBuilderState(id, toOptions(handle.props, contextI18n()))
  let controller: FilterBuilderController | undefined

  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const current = controller = new FilterBuilderController(node, state, {
      onValueChange: group => handle.props.onValueChange?.(group),
      render: () => { void handle.update() },
    })
    current.connect()
    signal.addEventListener('abort', () => {
      current.disconnect()
      controller = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    state.sync(toOptions(props, contextI18n()))
    const view = state.view
    handle.queueTask(() => controller?.sync())

    return (
      <div
        class={cls('filter-builder', props.class)}
        role="group"
        aria-label={view.groupLabel}
        aria-labelledby={view.groupLabelledby}
        aria-describedby={view.describedBy}
        data-disabled={props.disabled ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        {props.label && <span id={`${id}-label`} class="filter-builder-label">{props.label}</span>}
        <div class="filter-builder-body" />
        <input
          type="text"
          class="filter-builder-value"
          name={props.name}
          defaultValue={view.serialized}
          disabled={props.disabled}
          required={view.behavior === 'native' && props.required}
          tabIndex={-1}
          aria-hidden="true"
          autoComplete="off"
        />
        {props.description && <p id={`${id}-description`} class="filter-builder-description">{props.description}</p>}
        <p id={`${id}-error`} class="filter-builder-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        <p class="filter-builder-status" role="status">{view.status}</p>
      </div>
    )
  }
}
