import '@umstack/core/css/repeatable-rows'
import { createEffect, createMemo, createSignal, createUniqueId, For, omit, Show, untrack, type Accessor } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectRepeatableRows, RepeatableRowsState, syncRepeatableRows } from '@umstack/core'
import type { I18nContextValue, RepeatableRowValues, RepeatableRowView, RepeatableRowsOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'

export type { RepeatableField, RepeatableRowsLabels, RepeatableRowValues, RepeatableRowView } from '@umstack/core'

type FieldOptions = Omit<RepeatableRowsOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface RepeatableRowsProps
  extends FieldOptions, Omit<JSX.FieldsetHTMLAttributes<HTMLFieldSetElement>, 'children' | keyof FieldOptions> {
  onValueChange?: (value: RepeatableRowValues[]) => void
  /** Content of each row instead of the controls made from `fields`. Spread `repeatableControl(row(), name)` on its controls. */
  renderRow?: (row: Accessor<RepeatableRowView>) => JSX.Element
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: RepeatableRowsProps, i18n: I18nContextValue): RepeatableRowsOptions => ({
  fields: props.fields,
  value: props.value,
  defaultValue: props.defaultValue,
  name: props.name,
  minRows: props.minRows,
  maxRows: props.maxRows,
  allowDuplicate: props.allowDuplicate,
  allowReorder: props.allowReorder,
  labels: props.labels,
  i18n,
  required: props.required,
  disabled: props.disabled,
  readOnly: props.readOnly,
  label: props.label,
  description: props.description,
  errorMessage: props.errorMessage,
  validationBehavior: props.validationBehavior,
  ariaLabel: text(props['aria-label']),
  ariaLabelledby: text(props['aria-labelledby']),
  ariaDescribedby: text(props['aria-describedby']),
})

export function RepeatableRows(props: RepeatableRowsProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'fields', 'value', 'defaultValue', 'name', 'minRows', 'maxRows', 'allowDuplicate', 'allowReorder', 'labels', 'i18n',
    'required', 'disabled', 'readOnly', 'label', 'description', 'errorMessage', 'validationBehavior',
    'aria-label', 'aria-labelledby', 'aria-describedby', 'onValueChange', 'renderRow', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-repeatable-rows`
  const state = untrack(() => new RepeatableRowsState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLFieldSetElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, i18n()))
    return state.view
  })

  createEffect(view, current => { if (root) syncRepeatableRows(root, current) })
  onConnected(flushChanges => connectRepeatableRows(root!, state, {
    onValueChange: value => props.onValueChange?.(value),
    render: () => {
      setVersion(v => v + 1)
      flushChanges()
    },
  }))

  return (
    <fieldset
      {...rest}
      ref={node => {
        root = node
        untrack(() => { if (typeof props.ref === 'function') props.ref(node) })
      }}
      class={['repeatable-rows', props.class]}
      aria-label={view().groupLabel}
      aria-labelledby={view().groupLabelledby}
      aria-describedby={view().describedBy}
      data-disabled={props.disabled ? 'true' : undefined}
      data-readonly={props.readOnly ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <legend id={`${id}-label`} class="repeatable-rows-label">{props.label}</legend>
      </Show>
      <Show when={props.description}>
        <p id={`${id}-description`} class="repeatable-rows-description">{props.description}</p>
      </Show>
      <div class="repeatable-rows-list">
        <Show when={view().rows.length > 0} fallback={<p class="repeatable-rows-empty">{view().emptyText}</p>}>
          <For each={view().rows} keyed={row => row.key}>
            {row => (
              <div class="repeatable-row" role="group" aria-labelledby={row().labelId} data-row-key={row().key} data-row-index={row().index}>
                <div class="repeatable-row-header">
                  <span id={row().labelId} class="repeatable-row-title">{row().label}</span>
                  <Show when={!props.readOnly}>
                    <div class="repeatable-row-actions">
                      <Show when={props.allowReorder !== false}>
                        <button type="button" class="repeatable-row-btn" data-repeatable-action="up" data-row-index={row().index} aria-label={row().moveUpLabel} disabled={!row().canMoveUp}>↑</button>
                        <button type="button" class="repeatable-row-btn" data-repeatable-action="down" data-row-index={row().index} aria-label={row().moveDownLabel} disabled={!row().canMoveDown}>↓</button>
                      </Show>
                      <Show when={props.allowDuplicate !== false}>
                        <button type="button" class="repeatable-row-btn" data-repeatable-action="duplicate" data-row-index={row().index} aria-label={row().duplicateLabel} disabled={!row().canDuplicate}>{row().duplicateText}</button>
                      </Show>
                      <button type="button" class="repeatable-row-btn" data-repeatable-action="remove" data-row-index={row().index} aria-label={row().removeLabel} disabled={!row().canRemove}>{row().removeText}</button>
                    </div>
                  </Show>
                </div>
                <div class="repeatable-row-fields">
                  <Show
                    when={!props.renderRow}
                    fallback={untrack(() => props.renderRow?.(row))}
                  >
                    <For each={row().fields} keyed={item => item.fieldName}>
                      {item => (
                        <div class="repeatable-field">
                          <label for={item().id} class="repeatable-field-label">{item().label}</label>
                          <Show
                            when={item().type === 'select'}
                            fallback={(
                              <input
                                id={item().id}
                                type={item().type}
                                name={item().name}
                                class="repeatable-field-control"
                                data-row-index={row().index}
                                data-field-name={item().fieldName}
                                value={item().value}
                                placeholder={item().placeholder}
                                autocomplete={item().autocomplete}
                                min={item().min}
                                max={item().max}
                                step={item().step}
                                disabled={props.disabled}
                                readonly={props.readOnly}
                                required={item().required}
                                aria-required={item().ariaRequired ? 'true' : undefined}
                                aria-invalid={item().error ? 'true' : undefined}
                                aria-describedby={item().describedBy}
                              />
                            )}
                          >
                            <select
                              id={item().id}
                              name={item().name}
                              class="repeatable-field-control"
                              data-row-index={row().index}
                              data-field-name={item().fieldName}
                              value={item().value}
                              disabled={props.disabled || props.readOnly}
                              required={item().required}
                              aria-required={item().ariaRequired ? 'true' : undefined}
                              aria-invalid={item().error ? 'true' : undefined}
                              aria-describedby={item().describedBy}
                            >
                              <For each={item().options} keyed={false}>{opt => <option value={opt().value}>{opt().label}</option>}</For>
                            </select>
                            <Show when={props.readOnly && !props.disabled}>
                              <input type="hidden" name={item().name} value={item().value} />
                            </Show>
                          </Show>
                          <Show when={item().error}>
                            <span id={`${item().id}-error`} class="repeatable-field-error">{item().error}</span>
                          </Show>
                        </div>
                      )}
                    </For>
                  </Show>
                </div>
              </div>
            )}
          </For>
        </Show>
      </div>
      <Show when={view().limitText}>
        <p class="repeatable-rows-limit">{view().limitText}</p>
      </Show>
      <Show when={!props.readOnly}>
        <button type="button" class="repeatable-rows-add" data-repeatable-action="add" disabled={!view().canAdd}>
          {view().addLabel}
        </button>
      </Show>
      <p id={`${id}-error`} class="repeatable-rows-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      <p class="repeatable-rows-status" role="status">{view().status}</p>
      <input type="text" class="repeatable-rows-sentinel" tabindex={-1} aria-hidden="true" disabled={props.disabled} />
    </fieldset>
  )
}
