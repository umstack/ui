import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectWeekPicker, syncWeekPicker, WeekPickerState } from '@umstack/core'
import type { AccessibilityProps, I18nContextValue, SemanticColor, WeekPickerOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/week-picker'

export type { WeekPickerLabels } from '@umstack/core'

export interface WeekPickerProps
  extends AccessibilityProps, Omit<WeekPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  color?: SemanticColor
  name?: string
  onValueChange?: (value: string) => void
  onFocusChange?: (date: string) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: WeekPickerProps, i18n: I18nContextValue): WeekPickerOptions => ({
  ...props,
  i18n: props.i18n ?? i18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function WeekPicker(handle: Handle<WeekPickerProps>) {
  const id = `${handle.id}-week-picker`
  const contextI18n = useI18n(handle)
  const state = new WeekPickerState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLDivElement | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectWeekPicker(node, state, {
      onValueChange: value => handle.props.onValueChange?.(value),
      onFocusChange: date => handle.props.onFocusChange?.(date),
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
    handle.queueTask(() => { if (root) syncWeekPicker(root, view) })
    return (
      <div
        class={cls('week-picker', props.class)}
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
        {props.label && <span class="week-picker-label">{props.label}</span>}
        <div class="week-picker-header">
          <button type="button" class="week-picker-nav" data-week-nav="-1" aria-label={view.previousMonthLabel} disabled={view.previousDisabled}>‹</button>
          <div class="week-picker-title" aria-live="polite" aria-atomic="true">{view.title}</div>
          <button type="button" class="week-picker-nav" data-week-nav="1" aria-label={view.nextMonthLabel} disabled={view.nextDisabled}>›</button>
        </div>
        <table class="week-picker-grid" role="grid" aria-label={view.title} aria-readonly={props.readOnly ? 'true' : undefined}>
          <thead>
            <tr>
              <th scope="col" class="week-picker-week-col">{view.weekHeader}</th>
              {view.weekdays.map((wd, index) => <th key={index} scope="col" abbr={wd.long}>{wd.short}</th>)}
            </tr>
          </thead>
          <tbody>
            {view.rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                <th scope="row" class="week-picker-week-col">
                  <button
                    type="button"
                    class="week-picker-week-btn"
                    data-week-row={row.week}
                    tabindex={-1}
                    aria-label={row.weekLabel}
                    disabled={row.disabled}
                    aria-disabled={row.disabled || row.unavailable ? 'true' : undefined}
                    data-selected={row.selected ? 'true' : undefined}
                    data-unavailable={row.unavailable ? 'true' : undefined}
                  >
                    {row.weekText}
                  </button>
                </th>
                {row.days.map(day => (
                  <td key={day.date} aria-selected={day.selected}>
                    <button
                      type="button"
                      class="week-picker-day"
                      data-week-date={day.date}
                      data-week={day.week}
                      tabindex={day.focused && !day.disabled ? 0 : -1}
                      disabled={day.disabled}
                      aria-disabled={day.disabled || day.unavailable ? 'true' : undefined}
                      aria-label={day.label}
                      aria-current={day.today ? 'date' : undefined}
                      data-selected={day.selected ? 'true' : undefined}
                      data-today={day.today ? 'true' : undefined}
                      data-outside={day.outside ? 'true' : undefined}
                      data-unavailable={day.unavailable ? 'true' : undefined}
                    >
                      {day.text}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {(view.summary || view.canClear) && (
          <div class="week-picker-footer">
            <span class="week-picker-summary">{view.summary}</span>
            {view.canClear && <button type="button" class="week-picker-clear" data-week-clear="">{view.clearLabel}</button>}
          </div>
        )}
        <div class="week-picker-helper">
          {props.description && <p id={`${id}-description`} class="week-picker-description">{props.description}</p>}
          <p id={`${id}-error`} class="week-picker-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        </div>
        <p class="week-picker-status" role="status">{view.status}</p>
        <input type="hidden" class="week-picker-value" name={props.name} value={view.value} disabled={props.disabled} />
        <input type="text" class="week-picker-proxy" tabindex={-1} aria-hidden="true" value={view.value} disabled={props.disabled} required={view.behavior === 'native' && props.required && !props.readOnly} />
      </div>
    )
  }
}
