import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectMonthPicker, MonthPickerState, syncMonthPicker } from '@umstack/core'
import type { AccessibilityProps, I18nContextValue, MonthPickerOptions, SemanticColor } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/month-picker'

export type { MonthPickerLabels } from '@umstack/core'

export interface MonthPickerProps
  extends AccessibilityProps, Omit<MonthPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  color?: SemanticColor
  name?: string
  onValueChange?: (value: string) => void
  onFocusChange?: (value: string) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: MonthPickerProps, i18n: I18nContextValue): MonthPickerOptions => ({
  ...props,
  i18n: props.i18n ?? i18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function MonthPicker(handle: Handle<MonthPickerProps>) {
  const id = `${handle.id}-month-picker`
  const contextI18n = useI18n(handle)
  const state = new MonthPickerState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLDivElement | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectMonthPicker(node, state, {
      onValueChange: value => handle.props.onValueChange?.(value),
      onFocusChange: value => handle.props.onFocusChange?.(value),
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
    handle.queueTask(() => { if (root) syncMonthPicker(root, view) })
    return (
      <div
        class={cls('month-picker', props.class)}
        role="group"
        aria-label={view.groupLabel}
        aria-labelledby={props['aria-labelledby']}
        aria-describedby={view.describedBy}
        aria-disabled={props.disabled ? 'true' : undefined}
        data-color={props.color || 'primary'}
        data-disabled={props.disabled ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        {props.label && <span class="month-picker-label">{props.label}</span>}
        <div class="month-picker-header">
          <button type="button" class="month-picker-nav" data-month-nav="-1" aria-label={view.previousYearLabel} disabled={view.previousDisabled}>‹</button>
          <input type="number" class="month-picker-year" aria-label={view.yearLabel} min={view.minYear} max={view.maxYear} value={String(view.year)} disabled={props.disabled} />
          <button type="button" class="month-picker-nav" data-month-nav="1" aria-label={view.nextYearLabel} disabled={view.nextDisabled}>›</button>
        </div>
        <table class="month-picker-grid" role="grid" aria-label={view.gridLabel} aria-readonly={props.readOnly ? 'true' : undefined}>
          <tbody>
            {view.rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map(cell => (
                  <td key={cell.value} aria-selected={cell.selected}>
                    <button
                      type="button"
                      class="month-picker-cell"
                      data-month={cell.value}
                      tabindex={cell.focused && !cell.disabled ? 0 : -1}
                      disabled={cell.disabled}
                      aria-disabled={cell.disabled || cell.unavailable ? 'true' : undefined}
                      aria-label={cell.label}
                      aria-current={cell.current ? 'date' : undefined}
                      data-selected={cell.selected ? 'true' : undefined}
                      data-current={cell.current ? 'true' : undefined}
                      data-unavailable={cell.unavailable ? 'true' : undefined}
                    >
                      {cell.text}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {view.canClear && (
          <div class="month-picker-footer">
            <button type="button" class="month-picker-clear" data-month-clear="">{view.clearLabel}</button>
          </div>
        )}
        <div class="month-picker-helper">
          {props.description && <p id={`${id}-description`} class="month-picker-description">{props.description}</p>}
          <p id={`${id}-error`} class="month-picker-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        </div>
        <p class="month-picker-status" role="status">{view.status}</p>
        <input type="hidden" class="month-picker-value" name={props.name} value={view.value} disabled={props.disabled} />
        <input type="text" class="month-picker-proxy" tabindex={-1} aria-hidden="true" value={view.value} disabled={props.disabled} required={view.behavior === 'native' && props.required && !props.readOnly} />
      </div>
    )
  }
}
