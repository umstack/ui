import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectWorkingHours, syncWorkingHours, WorkingHoursState } from '@umstack/core'
import type { AccessibilityProps, I18nContextValue, WorkingHoursOptions, WorkingHoursSchedule } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/working-hours'

export type { WorkingHoursLabels, WorkingHoursSchedule } from '@umstack/core'

export interface WorkingHoursProps
  extends AccessibilityProps, Omit<WorkingHoursOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: WorkingHoursSchedule) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: WorkingHoursProps, i18n: I18nContextValue): WorkingHoursOptions => ({
  ...props,
  i18n: props.i18n ?? i18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function WorkingHours(handle: Handle<WorkingHoursProps>) {
  const id = `${handle.id}-working-hours`
  const contextI18n = useI18n(handle)
  const state = new WorkingHoursState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLDivElement | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectWorkingHours(node, state, {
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
    handle.queueTask(() => { if (root) syncWorkingHours(root, view) })
    const closedText = view.closedText
    const addBreakText = view.addBreakText
    const copyText = view.copyText

    return (
      <div
        class={cls('working-hours', props.class)}
        role="group"
        aria-label={view.groupLabel}
        aria-labelledby={props['aria-labelledby']}
        aria-describedby={view.describedBy}
        aria-disabled={props.disabled ? 'true' : undefined}
        data-disabled={props.disabled ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        {props.label && <span class="working-hours-label">{props.label}</span>}
        <div class="working-hours-days">
          {view.days.map(day => (
            <div key={day.day} class="working-hours-day" data-day={day.day} data-invalid={day.error ? 'true' : undefined}>
              <div class="working-hours-day-head">
                <span class="working-hours-day-name">{day.label}</span>
                <label class="working-hours-closed-toggle">
                  <input type="checkbox" data-wh-closed={day.day} checked={day.closed} disabled={view.locked} aria-label={day.closedLabel} />
                  <span>{closedText}</span>
                </label>
                <div class="working-hours-actions">
                  {day.canAddBreak && (
                    <button type="button" class="working-hours-btn" data-wh-add-break={day.day} aria-label={day.addBreakLabel}>{addBreakText}</button>
                  )}
                  {!view.locked && (
                    <button type="button" class="working-hours-btn" data-wh-copy-open={day.day} aria-label={day.copyLabel} aria-expanded={day.copyOpen}>{copyText}</button>
                  )}
                </div>
              </div>
              {!day.closed && (
                <div class="working-hours-shifts">
                  {day.shifts.map(shift => (
                    <div key={shift.index}>
                      <div class="working-hours-shift-row">
                        <input type="time" class="working-hours-time" data-wh-time="start" data-wh-day={day.day} data-wh-shift={shift.index} value={shift.start} disabled={props.disabled} readOnly={props.readOnly} aria-label={shift.startLabel} />
                        <span class="working-hours-dash" aria-hidden="true">–</span>
                        <input type="time" class="working-hours-time" data-wh-time="end" data-wh-day={day.day} data-wh-shift={shift.index} value={shift.end} disabled={props.disabled} readOnly={props.readOnly} aria-label={shift.endLabel} />
                        {shift.overnight && <span class="working-hours-badge" data-overnight="true">{shift.overnightBadge}</span>}
                        {shift.canRemove && (
                          <button type="button" class="working-hours-btn" data-wh-day={day.day} data-wh-remove-shift={shift.index} aria-label={shift.removeLabel}>×</button>
                        )}
                      </div>
                      {shift.breakAfter && <div class="working-hours-break">{shift.breakAfter}</div>}
                    </div>
                  ))}
                </div>
              )}
              {day.copyOpen && (
                <div class="working-hours-copy-panel">
                  <p class="working-hours-copy-title">{day.copyHeading}</p>
                  <div class="working-hours-copy-presets">
                    <button type="button" class="working-hours-btn" data-wh-copy-preset="weekdays">{view.copyWeekdaysLabel}</button>
                    <button type="button" class="working-hours-btn" data-wh-copy-preset="weekend">{view.copyWeekendLabel}</button>
                    <button type="button" class="working-hours-btn" data-wh-copy-preset="all">{view.copyAllLabel}</button>
                  </div>
                  <div class="working-hours-copy-targets">
                    {day.copyTargets.map(target => (
                      <label key={target.day} class="working-hours-copy-option">
                        <input type="checkbox" data-wh-copy-target={target.day} checked={target.checked} />
                        <span>{target.shortLabel}</span>
                      </label>
                    ))}
                  </div>
                  <div class="working-hours-copy-footer">
                    <button type="button" class="working-hours-btn" data-wh-copy-preset="apply">{view.copyApplyLabel}</button>
                    <button type="button" class="working-hours-btn" data-wh-copy-preset="cancel">{view.copyCancelLabel}</button>
                  </div>
                </div>
              )}
              {day.error && <p id={day.errorId} class="working-hours-day-error">{day.error}</p>}
            </div>
          ))}
        </div>
        <div class="working-hours-helper">
          {props.description && <p id={`${id}-description`} class="working-hours-description">{props.description}</p>}
          <p id={`${id}-error`} class="working-hours-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        </div>
        <p class="working-hours-status" role="status">{view.status}</p>
        <input type="hidden" class="working-hours-value" name={props.name} value={view.serialized} disabled={props.disabled} />
        <input type="text" class="working-hours-proxy" tabindex={-1} aria-hidden="true" value={view.serialized} disabled={props.disabled} />
      </div>
    )
  }
}
