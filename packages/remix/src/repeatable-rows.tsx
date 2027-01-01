import '@umstack/core/css/repeatable-rows'
import { ref } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import { cls, connectRepeatableRows, RepeatableRowsState, syncRepeatableRows } from '@umstack/core'
import type { AccessibilityProps, I18nContextValue, RepeatableRowValues, RepeatableRowView, RepeatableRowsOptions } from '@umstack/core'
import { useI18n } from './i18n.js'

export type { RepeatableField, RepeatableRowsLabels, RepeatableRowValues, RepeatableRowView } from '@umstack/core'

export interface RepeatableRowsProps
  extends AccessibilityProps, Omit<RepeatableRowsOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onValueChange?: (value: RepeatableRowValues[]) => void
  /** Content of each row instead of the controls made from `fields`. Spread `repeatableControl(row, name)` on its controls. */
  renderRow?: (row: RepeatableRowView) => RemixNode
  class?: string
  mix?: MixValue<HTMLFieldSetElement>
}

const fieldOptions = (props: RepeatableRowsProps, contextI18n: I18nContextValue): RepeatableRowsOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function RepeatableRows(handle: Handle<RepeatableRowsProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-repeatable-rows`
  const state = new RepeatableRowsState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLFieldSetElement | undefined
  const bind = ref((node: HTMLFieldSetElement, signal) => {
    root = node
    const disconnect = connectRepeatableRows(node, state, {
      onValueChange: value => handle.props.onValueChange?.(value),
      render: () => { void handle.update() },
    })
    signal.addEventListener('abort', () => {
      disconnect()
      root = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    state.sync(fieldOptions(props, contextI18n()))
    const view = state.view
    handle.queueTask(() => { if (root) syncRepeatableRows(root, view) })
    const allowReorder = props.allowReorder !== false
    const allowDuplicate = props.allowDuplicate !== false
    return (
      <fieldset
        class={cls('repeatable-rows', props.class)}
        aria-label={view.groupLabel}
        aria-labelledby={view.groupLabelledby}
        aria-describedby={view.describedBy}
        data-disabled={props.disabled ? 'true' : undefined}
        data-readonly={props.readOnly ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        {props.label && <legend id={`${id}-label`} class="repeatable-rows-label">{props.label}</legend>}
        {props.description && <p id={`${id}-description`} class="repeatable-rows-description">{props.description}</p>}
        <div class="repeatable-rows-list">
          {view.rows.length === 0 ? (
            <p class="repeatable-rows-empty">{view.emptyText}</p>
          ) : (
            view.rows.map(row => (
              <div key={row.key} class="repeatable-row" role="group" aria-labelledby={row.labelId} data-row-key={row.key} data-row-index={row.index}>
                <div class="repeatable-row-header">
                  <span id={row.labelId} class="repeatable-row-title">{row.label}</span>
                  {!props.readOnly && (
                    <div class="repeatable-row-actions">
                      {allowReorder && (
                        <>
                          <button type="button" class="repeatable-row-btn" data-repeatable-action="up" data-row-index={row.index} aria-label={row.moveUpLabel} disabled={!row.canMoveUp}>↑</button>
                          <button type="button" class="repeatable-row-btn" data-repeatable-action="down" data-row-index={row.index} aria-label={row.moveDownLabel} disabled={!row.canMoveDown}>↓</button>
                        </>
                      )}
                      {allowDuplicate && (
                        <button type="button" class="repeatable-row-btn" data-repeatable-action="duplicate" data-row-index={row.index} aria-label={row.duplicateLabel} disabled={!row.canDuplicate}>{row.duplicateText}</button>
                      )}
                      <button type="button" class="repeatable-row-btn" data-repeatable-action="remove" data-row-index={row.index} aria-label={row.removeLabel} disabled={!row.canRemove}>{row.removeText}</button>
                    </div>
                  )}
                </div>
                <div class="repeatable-row-fields">
                  {props.renderRow ? props.renderRow(row) : row.fields.map(item => (
                    <div key={item.fieldName} class="repeatable-field">
                      <label for={item.id} class="repeatable-field-label">{item.label}</label>
                      {item.type === 'select' ? (
                        <select
                          id={item.id}
                          name={item.name}
                          class="repeatable-field-control"
                          data-row-index={row.index}
                          data-field-name={item.fieldName}
                          value={item.value}
                          disabled={props.disabled || props.readOnly}
                          required={item.required}
                          aria-required={item.ariaRequired ? 'true' : undefined}
                          aria-invalid={item.error ? 'true' : undefined}
                          aria-describedby={item.describedBy}
                        >
                          {item.options.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                        </select>
                      ) : (
                        <input
                          id={item.id}
                          type={item.type as 'text'}
                          name={item.name}
                          class="repeatable-field-control"
                          data-row-index={row.index}
                          data-field-name={item.fieldName}
                          defaultValue={item.value}
                          placeholder={item.placeholder}
                          autoComplete={item.autocomplete}
                          min={item.min}
                          max={item.max}
                          step={item.step}
                          disabled={props.disabled}
                          readOnly={props.readOnly}
                          required={item.required}
                          aria-required={item.ariaRequired ? 'true' : undefined}
                          aria-invalid={item.error ? 'true' : undefined}
                          aria-describedby={item.describedBy}
                        />
                      )}
                      {item.type === 'select' && props.readOnly && !props.disabled && (
                        <input type="hidden" name={item.name} value={item.value} />
                      )}
                      {item.error && <span id={`${item.id}-error`} class="repeatable-field-error">{item.error}</span>}
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
        {view.limitText && <p class="repeatable-rows-limit">{view.limitText}</p>}
        {!props.readOnly && (
          <button type="button" class="repeatable-rows-add" data-repeatable-action="add" disabled={!view.canAdd}>
            {view.addLabel}
          </button>
        )}
        <p id={`${id}-error`} class="repeatable-rows-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        <p class="repeatable-rows-status" role="status">{view.status}</p>
        <input type="text" class="repeatable-rows-sentinel" tabIndex={-1} aria-hidden="true" disabled={props.disabled} />
      </fieldset>
    )
  }
}
