import '@umstack/core/css/repeatable-rows'
import { useEffect, useId, useRef, useState, type ReactNode, type Ref } from 'react'
import { cls, connectRepeatableRows, RepeatableRowsState, syncRepeatableRows } from '@umstack/core'
import type { AccessibilityProps, RepeatableRowsOptions, RepeatableRowValues, RepeatableRowView } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

export type { RepeatableField, RepeatableRowsLabels, RepeatableRowValues, RepeatableRowView } from '@umstack/core'

export interface RepeatableRowsProps
  extends AccessibilityProps, Omit<RepeatableRowsOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onValueChange?: (value: RepeatableRowValues[]) => void
  /** Content of each row instead of the controls made from `fields`. Spread `repeatableControl(row, name)` on its controls. */
  renderRow?: (row: RepeatableRowView) => ReactNode
  className?: string
  ref?: Ref<HTMLFieldSetElement>
}

export function RepeatableRows({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  onValueChange,
  renderRow,
  className,
  ref,
  ...field
}: RepeatableRowsProps) {
  'use no memo'
  const id = `um-rr-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: RepeatableRowsOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new RepeatableRowsState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLFieldSetElement | null>(null)
  const latestRef = useRef({ onValueChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    latestRef.current = { onValueChange }
    if (rootRef.current) syncRepeatableRows(rootRef.current, view)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectRepeatableRows(rootRef.current, state, {
      onValueChange: value => latestRef.current.onValueChange?.(value),
      render: () => setVersion(v => v + 1),
    })
  }, [state])

  const allowReorder = field.allowReorder !== false
  const allowDuplicate = field.allowDuplicate !== false

  return (
    <fieldset
      ref={setRootRef}
      className={cls('repeatable-rows', className)}
      aria-label={view.groupLabel}
      aria-labelledby={view.groupLabelledby}
      aria-describedby={view.describedBy}
      data-disabled={field.disabled ? 'true' : undefined}
      data-readonly={field.readOnly ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && <legend id={`${id}-label`} className="repeatable-rows-label">{field.label}</legend>}
      {field.description && <p id={`${id}-description`} className="repeatable-rows-description">{field.description}</p>}
      <div className="repeatable-rows-list">
        {view.rows.length === 0 ? (
          <p className="repeatable-rows-empty">{view.emptyText}</p>
        ) : (
          view.rows.map(row => (
            <div key={row.key} className="repeatable-row" role="group" aria-labelledby={row.labelId} data-row-key={row.key} data-row-index={row.index}>
              <div className="repeatable-row-header">
                <span id={row.labelId} className="repeatable-row-title">{row.label}</span>
                {!field.readOnly && (
                  <div className="repeatable-row-actions">
                    {allowReorder && (
                      <>
                        <button type="button" className="repeatable-row-btn" data-repeatable-action="up" data-row-index={row.index} aria-label={row.moveUpLabel} disabled={!row.canMoveUp}>↑</button>
                        <button type="button" className="repeatable-row-btn" data-repeatable-action="down" data-row-index={row.index} aria-label={row.moveDownLabel} disabled={!row.canMoveDown}>↓</button>
                      </>
                    )}
                    {allowDuplicate && (
                      <button type="button" className="repeatable-row-btn" data-repeatable-action="duplicate" data-row-index={row.index} aria-label={row.duplicateLabel} disabled={!row.canDuplicate}>{row.duplicateText}</button>
                    )}
                    <button type="button" className="repeatable-row-btn" data-repeatable-action="remove" data-row-index={row.index} aria-label={row.removeLabel} disabled={!row.canRemove}>{row.removeText}</button>
                  </div>
                )}
              </div>
              <div className="repeatable-row-fields">
                {renderRow ? renderRow(row) : row.fields.map(item => (
                  <div key={item.fieldName} className="repeatable-field">
                    <label htmlFor={item.id} className="repeatable-field-label">{item.label}</label>
                    {item.type === 'select' ? (
                      <select
                        id={item.id}
                        name={item.name}
                        className="repeatable-field-control"
                        data-row-index={row.index}
                        data-field-name={item.fieldName}
                        defaultValue={item.value}
                        disabled={field.disabled || field.readOnly}
                        required={item.required}
                        aria-required={item.ariaRequired || undefined}
                        aria-invalid={item.error ? 'true' : undefined}
                        aria-describedby={item.describedBy}
                      >
                        {item.options.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                      </select>
                    ) : (
                      <input
                        id={item.id}
                        type={item.type}
                        name={item.name}
                        className="repeatable-field-control"
                        data-row-index={row.index}
                        data-field-name={item.fieldName}
                        defaultValue={item.value}
                        placeholder={item.placeholder}
                        autoComplete={item.autocomplete}
                        min={item.min}
                        max={item.max}
                        step={item.step}
                        disabled={field.disabled}
                        readOnly={field.readOnly}
                        required={item.required}
                        aria-required={item.ariaRequired || undefined}
                        aria-invalid={item.error ? 'true' : undefined}
                        aria-describedby={item.describedBy}
                      />
                    )}
                    {item.type === 'select' && field.readOnly && !field.disabled && (
                      <input type="hidden" name={item.name} value={item.value} />
                    )}
                    {item.error && <span id={`${item.id}-error`} className="repeatable-field-error">{item.error}</span>}
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
      {view.limitText && <p className="repeatable-rows-limit">{view.limitText}</p>}
      {!field.readOnly && (
        <button type="button" className="repeatable-rows-add" data-repeatable-action="add" disabled={!view.canAdd}>
          {view.addLabel}
        </button>
      )}
      <p id={`${id}-error`} className="repeatable-rows-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      <p className="repeatable-rows-status" role="status">{view.status}</p>
      <input type="text" className="repeatable-rows-sentinel" tabIndex={-1} aria-hidden="true" disabled={field.disabled} />
    </fieldset>
  )
}
