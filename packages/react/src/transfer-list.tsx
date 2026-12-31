import '@umstack/core/css/transfer-list'
import { cls, TransferListController, TransferListState } from '@umstack/core'
import type {
  AccessibilityProps,
  TransferListActionView,
  TransferListOptions,
  TransferListPanel,
  TransferListView,
} from '@umstack/core'
import { useEffect, useId, useLayoutEffect, useReducer, useRef, useState, type Ref } from 'react'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

export type { TransferListItem, TransferListLabels } from '@umstack/core'

export interface TransferListProps
  extends AccessibilityProps, Omit<TransferListOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  /** Submits one field for each chosen value, in order. */
  name?: string
  /** Receives the chosen values in order. */
  onValueChange?: (value: string[]) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function TransferList({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  name,
  onValueChange,
  className,
  ref,
  ...field
}: TransferListProps) {
  'use no memo'
  const contextI18n = useI18n()
  const id = `um-tl-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const options: TransferListOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new TransferListState(id, options))
  const [, rerender] = useReducer((count: number) => count + 1, 0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const controllerRef = useRef<TransferListController | null>(null)
  const latest = useRef({ name, onValueChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useIsomorphicLayoutEffect(() => {
    latest.current = { name, onValueChange }
    controllerRef.current?.update()
  })
  useIsomorphicLayoutEffect(() => {
    const controller = new TransferListController(rootRef.current!, state, {
      name: () => latest.current.name,
      onValueChange: value => latest.current.onValueChange?.(value),
      render: rerender,
    })
    controllerRef.current = controller
    return () => {
      controller.dispose()
      controllerRef.current = null
    }
  }, [state])

  return (
    <div
      ref={setRootRef}
      className={cls('transfer-list', className)}
      role="group"
      aria-label={view.groupLabel}
      aria-labelledby={view.groupLabelledby}
      aria-describedby={view.describedBy}
      data-disabled={field.disabled ? 'true' : undefined}
      data-readonly={field.readOnly ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && <span id={`${id}-label`} className="transfer-list-label">{field.label}</span>}
      {field.description && <p id={`${id}-description`} className="transfer-list-description">{field.description}</p>}
      <div className="transfer-list-layout">
        <Panel panel={view.available} view={view} field={field} />
        <div className="transfer-list-moves"><Actions actions={view.moves} locked={view.locked} /></div>
        <Panel panel={view.chosen} view={view} field={field} />
      </div>
      <span className="transfer-list-values" hidden />
      <p id={`${id}-error`} className="transfer-list-error" aria-live="polite">{view.error}</p>
    </div>
  )
}

function Actions({ actions, locked }: { actions: TransferListActionView[]; locked: boolean }) {
  return actions.map(({ action, label, inactive }) => (
    <button
      key={action}
      type="button"
      className="transfer-list-button"
      data-transfer-action={action}
      aria-label={label}
      title={label}
      aria-disabled={inactive || undefined}
      disabled={locked}
    />
  ))
}

// Inputs stay uncontrolled: the controller owns their live values.
function Panel({ panel, view, field }: {
  panel: TransferListPanel
  view: TransferListView
  field: Pick<TransferListOptions, 'disabled' | 'readOnly' | 'required'>
}) {
  const chosen = panel.side === 'chosen'
  return (
    <div className="transfer-list-panel" data-side={panel.side}>
      <div className="transfer-list-header">
        <span id={panel.titleId} className="transfer-list-title">{panel.title}</span>
        <span id={panel.countId} className="transfer-list-count">{panel.count}</span>
      </div>
      {view.searchable && (
        <input
          type="search"
          className="transfer-list-search"
          aria-label={panel.searchLabel}
          placeholder={panel.searchText}
          autoComplete="off"
          disabled={field.disabled}
        />
      )}
      <label className="transfer-list-select-all">
        <input type="checkbox" className="transfer-list-select-all-input" aria-label={panel.selectAllLabel} disabled={view.locked} />
        <span>{panel.selectAllText}</span>
      </label>
      <ul
        id={panel.listId}
        className="transfer-list-items"
        role="listbox"
        aria-multiselectable="true"
        aria-labelledby={panel.titleId}
        aria-describedby={panel.describedBy}
        aria-activedescendant={panel.activeId}
        aria-keyshortcuts={panel.keyShortcuts}
        aria-disabled={field.disabled || undefined}
        aria-readonly={field.readOnly || undefined}
        aria-required={(chosen && field.required) || undefined}
        aria-invalid={(chosen && !!view.error) || undefined}
        tabIndex={panel.tabIndex}
        hidden={!panel.rows.length}
      >
        {panel.rows.map(row => (
          <li
            key={row.value}
            id={row.id}
            className="transfer-list-item"
            role="option"
            aria-selected={row.selected}
            aria-disabled={row.disabled || undefined}
            data-value={row.value}
            data-selected={row.selected ? 'true' : undefined}
            data-disabled={row.disabled ? 'true' : undefined}
            data-active={row.active ? 'true' : undefined}
          >
            <span className="transfer-list-mark" aria-hidden="true" />
            <span className="transfer-list-content">
              {row.label}
              {row.description && <> <span className="transfer-list-item-description">{row.description}</span></>}
            </span>
          </li>
        ))}
      </ul>
      {panel.message && <p className="transfer-list-empty">{panel.message}</p>}
      {chosen && view.orders.length > 0 && (
        <div className="transfer-list-orders"><Actions actions={view.orders} locked={view.locked} /></div>
      )}
    </div>
  )
}
