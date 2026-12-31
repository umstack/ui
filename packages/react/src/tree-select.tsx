import '@umstack/core/css/tree-view'
import '@umstack/core/css/tree-select'
import { cls, TreeSelectController, TreeSelectState } from '@umstack/core'
import type { AccessibilityProps, InputVariant, Radius, Size, TreeSelectOptions } from '@umstack/core'
import { useEffect, useId, useRef, useState, type CSSProperties, type Ref } from 'react'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

export type { TreeSelectLabels } from '@umstack/core'

export interface TreeSelectProps
  extends AccessibilityProps, Omit<TreeSelectOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  /** The form receives one entry per selected key. */
  name?: string
  /** With several choices, a fully ticked parent is reported instead of its children. */
  onSelectionChange?: (keys: string[]) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function TreeSelect(props: TreeSelectProps) {
  const {
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    variant = 'flat',
    size = 'md',
    radius,
    fullWidth = true,
    name,
    onSelectionChange,
    className,
    ref,
    ...field
  } = props
  const contextI18n = useI18n()
  const resolvedI18n = field.i18n ?? contextI18n
  const id = `um-ts-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const options: TreeSelectOptions = { ...field, i18n: resolvedI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new TreeSelectState(id, options))
  const [, setVersion] = useState(0)
  const syncedProps = useRef(props)
  const syncedI18n = useRef(resolvedI18n)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const controllerRef = useRef<TreeSelectController | null>(null)
  const callbackRef = useRef(onSelectionChange)
  const setRootRef = useMergedRef(rootRef, ref)

  // Moving through the tree renders again with the same props and does not index the items again.
  if (syncedProps.current !== props || syncedI18n.current !== resolvedI18n) {
    syncedProps.current = props
    syncedI18n.current = resolvedI18n
    state.sync(options)
  }
  const view = state.view

  useEffect(() => {
    const abort = new AbortController()
    const controller = new TreeSelectController(rootRef.current!, state, {
      onSelectionChange: keys => callbackRef.current?.(keys),
      render: () => setVersion(version => version + 1),
    })
    controllerRef.current = controller
    controller.connect(abort.signal)
    return () => { abort.abort(); controllerRef.current = null }
  }, [state])
  useEffect(() => {
    callbackRef.current = onSelectionChange
    controllerRef.current?.paint()
  })

  return (
    <div
      ref={setRootRef}
      className={cls('tree-select', className)}
      data-variant={variant}
      data-size={size}
      data-radius={radius}
      data-full-width={fullWidth ? 'true' : undefined}
      data-disabled={field.disabled ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && <label id={`${id}-label`} htmlFor={`${id}-trigger`} className="tree-select-label">{field.label}</label>}
      <div className="tree-select-field">
        <button
          type="button"
          id={`${id}-trigger`}
          className="tree-select-trigger"
          role="combobox"
          aria-haspopup="dialog"
          aria-expanded={view.open}
          aria-controls={`${id}-popover`}
          aria-label={view.ariaLabel}
          aria-labelledby={view.ariaLabelledby}
          aria-describedby={view.describedBy}
          aria-required={field.required || undefined}
          aria-readonly={field.readOnly || undefined}
          aria-invalid={view.error ? 'true' : undefined}
          disabled={field.disabled}
          popoverTarget={view.locked ? undefined : `${id}-popover`}
        >
          <span className="tree-select-value" data-empty={view.empty ? 'true' : undefined}>{view.text}</span>
        </button>
        {view.showClear && <button type="button" className="tree-select-clear" aria-label={view.labels.clear}>×</button>}
        <select className="tree-select-native" name={name} disabled={field.disabled} required={view.required} tabIndex={-1} aria-hidden="true" />
      </div>
      <div
        id={`${id}-popover`}
        className="tree-select-popover"
        popover="auto"
        role="dialog"
        tabIndex={-1}
        dir={resolvedI18n.hasProvider ? resolvedI18n.direction : undefined}
        aria-label={view.ariaLabel}
        aria-labelledby={view.ariaLabelledby}
      >
        {field.searchable && (
          <input type="search" className="tree-select-search" autoComplete="off" enterKeyHint="search"
            aria-label={view.labels.search} placeholder={view.labels.search} />
        )}
        <div className="tree-view">
          <div
            className="tree-view-items"
            role="tree"
            aria-label={view.ariaLabel}
            aria-labelledby={view.ariaLabelledby}
            aria-multiselectable={view.multiple || undefined}
            hidden={!view.rows.length}
          >
            {view.rows.map(row => (
              <div
                key={row.key}
                {...row.attributes}
                className="tree-view-item"
                tabIndex={row.kind === 'loading' ? undefined : row.tabIndex}
                style={{ '--tree-view-level': row.level } as CSSProperties}
              >
                <span {...row.toggleAttributes} className="tree-view-toggle" />
                <span className="tree-view-content">
                  {row.text}
                  {row.kind === 'item' && row.item.description && <span className="tree-view-description">{row.item.description}</span>}
                </span>
              </div>
            ))}
          </div>
          <div className="tree-view-empty" hidden={!view.open || view.rows.length > 0}>{view.emptyText}</div>
          <span className="tree-view-announcement" role="status">{view.announcement}</span>
          <span className="tree-view-announcement" role="status">{view.searchStatus}</span>
        </div>
      </div>
      {field.description && <p id={`${id}-description`} className="tree-select-description">{field.description}</p>}
      <p id={`${id}-error`} className="tree-select-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
    </div>
  )
}
