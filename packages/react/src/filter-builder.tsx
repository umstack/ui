import { useEffect, useId, useLayoutEffect, useRef, useState, type Ref } from 'react'
import { cls, FilterBuilderController, FilterBuilderState } from '@umstack/core'
import type { AccessibilityProps, FilterBuilderOptions, FilterGroup } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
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
  className?: string
  ref?: Ref<HTMLDivElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function FilterBuilder({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  name,
  onValueChange,
  className,
  ref,
  ...field
}: FilterBuilderProps) {
  'use no memo'
  const id = `um-fb-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: FilterBuilderOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new FilterBuilderState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const controllerRef = useRef<FilterBuilderController | null>(null)
  const callbackRef = useRef(onValueChange)
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useIsomorphicLayoutEffect(() => {
    callbackRef.current = onValueChange
    controllerRef.current?.sync()
  })
  useIsomorphicLayoutEffect(() => {
    const controller = new FilterBuilderController(rootRef.current!, state, {
      onValueChange: group => callbackRef.current?.(group),
      render: () => setVersion(version => version + 1),
    })
    controllerRef.current = controller
    controller.connect()
    return () => {
      controller.disconnect()
      controllerRef.current = null
    }
  }, [state])

  return (
    <div
      ref={setRootRef}
      className={cls('filter-builder', className)}
      role="group"
      aria-label={view.groupLabel}
      aria-labelledby={view.groupLabelledby}
      aria-describedby={view.describedBy}
      data-disabled={field.disabled ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && <span id={`${id}-label`} className="filter-builder-label">{field.label}</span>}
      <div className="filter-builder-body" />
      <input
        type="text"
        className="filter-builder-value"
        name={name}
        defaultValue={view.serialized}
        disabled={field.disabled}
        required={view.behavior === 'native' && field.required}
        tabIndex={-1}
        aria-hidden="true"
        autoComplete="off"
      />
      {field.description && <p id={`${id}-description`} className="filter-builder-description">{field.description}</p>}
      <p id={`${id}-error`} className="filter-builder-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      <p className="filter-builder-status" role="status">{view.status}</p>
    </div>
  )
}
