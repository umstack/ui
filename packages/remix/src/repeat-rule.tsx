import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectRepeatRule, RepeatRuleState, syncRepeatRule } from '@umstack/core'
import type { AccessibilityProps, RepeatRuleOptions, SemanticColor } from '@umstack/core'
import '@umstack/core/css/repeat-rule'

export type { RepeatRuleLabels } from '@umstack/core'

export interface RepeatRuleProps
  extends AccessibilityProps, Omit<RepeatRuleOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  color?: SemanticColor
  name?: string
  onValueChange?: (value: string) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: RepeatRuleProps): RepeatRuleOptions => ({
  ...props,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function RepeatRule(handle: Handle<RepeatRuleProps>) {
  const id = `${handle.id}-repeat-rule`
  const state = new RepeatRuleState(id, fieldOptions(handle.props))
  let root: HTMLDivElement | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectRepeatRule(node, state, {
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
    state.sync(fieldOptions(props))
    const view = state.view
    handle.queueTask(() => { if (root) syncRepeatRule(root, view) })

    return (
      <div
        class={cls('repeat-rule', props.class)}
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
        {props.label && <span class="repeat-rule-label">{props.label}</span>}
        <div class="repeat-rule-row">
          <select class="repeat-rule-select" data-rr-field="freq" aria-label={view.frequencyLabel} value={view.spec.freq} disabled={view.locked}>
            {view.frequencies.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
          <input type="number" class="repeat-rule-input" data-rr-field="interval" aria-label={view.intervalLabel} min={1} max={999} value={String(view.spec.interval)} disabled={props.disabled} readOnly={props.readOnly} />
        </div>

        {view.spec.freq === 'WEEKLY' && (
          <div class="repeat-rule-weekdays" role="group" aria-label={view.weekdaysLabel}>
            {view.weekdays.map(wd => (
              <button key={wd.code} type="button" class="repeat-rule-weekday" data-rr-weekday={wd.code} aria-label={wd.long} aria-pressed={wd.selected} disabled={view.locked}>
                {wd.short}
              </button>
            ))}
          </div>
        )}

        {view.spec.freq === 'MONTHLY' && (
          <div class="repeat-rule-row">
            <select class="repeat-rule-select" data-rr-field="monthlyMode" aria-label={view.monthlyModeLabel} value={view.spec.monthlyMode ?? 'monthday'} disabled={view.locked}>
              {view.monthlyModes.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
            {view.spec.monthlyMode !== 'weekday' ? (
              <select class="repeat-rule-select" data-rr-field="byMonthDay" aria-label={view.dayOfMonthLabel} value={String(view.spec.byMonthDay ?? 1)} disabled={view.locked}>
                {view.monthDays.map(item => <option key={item.value} value={String(item.value)}>{item.label}</option>)}
              </select>
            ) : (
              <>
                <select class="repeat-rule-select" data-rr-field="monthlyOrdinal" aria-label={view.ordinalLabel} value={String(view.spec.monthlyOrdinal ?? 1)} disabled={view.locked}>
                  {view.ordinals.map(item => <option key={item.value} value={String(item.value)}>{item.label}</option>)}
                </select>
                <select class="repeat-rule-select" data-rr-field="monthlyWeekday" aria-label={view.weekdayLabel} value={view.spec.monthlyWeekday ?? 'MO'} disabled={view.locked}>
                  {view.weekdays.map(wd => <option key={wd.code} value={wd.code}>{wd.long}</option>)}
                </select>
              </>
            )}
          </div>
        )}

        {view.spec.freq === 'YEARLY' && (
          <div class="repeat-rule-row">
            <select class="repeat-rule-select" data-rr-field="byMonth" aria-label={view.monthLabel} value={String(view.spec.byMonth ?? 1)} disabled={view.locked}>
              {view.months.map(item => <option key={item.value} value={String(item.value)}>{item.label}</option>)}
            </select>
            <select class="repeat-rule-select" data-rr-field="byMonthDay" aria-label={view.dayOfMonthLabel} value={String(view.spec.byMonthDay ?? 1)} disabled={view.locked}>
              {view.monthDays.map(item => <option key={item.value} value={String(item.value)}>{item.label}</option>)}
            </select>
          </div>
        )}

        <div class="repeat-rule-row">
          <select class="repeat-rule-select" data-rr-field="endMode" aria-label={view.endsLabel} value={view.spec.endMode} disabled={view.locked}>
            {view.endModes.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
          {view.spec.endMode === 'until' && (
            <input type="date" class="repeat-rule-input" data-rr-field="until" aria-label={view.untilDateLabel} min={view.minUntil} max={view.maxUntil} value={view.spec.until ?? ''} disabled={props.disabled} readOnly={props.readOnly} />
          )}
          {view.spec.endMode === 'count' && (
            <input type="number" class="repeat-rule-input" data-rr-field="count" aria-label={view.occurrencesLabel} min={1} max={9999} value={String(view.spec.count ?? 5)} disabled={props.disabled} readOnly={props.readOnly} />
          )}
        </div>

        {view.sentence && <p class="repeat-rule-summary" aria-live="polite">{view.sentence}</p>}

        <div class="repeat-rule-preview-box">
          <p class="repeat-rule-preview-heading">{view.previewHeading}</p>
          {view.preview.length > 0 ? (
            <ol class="repeat-rule-preview">
              {view.preview.map(item => (
                <li key={item.value} class="repeat-rule-preview-item" data-unavailable={item.unavailable ? 'true' : undefined}>
                  <time dateTime={item.value}>{item.text}</time>
                  {item.unavailable && <span class="repeat-rule-preview-badge">{view.unavailableBadge}</span>}
                </li>
              ))}
            </ol>
          ) : (
            <p class="repeat-rule-preview-empty">{view.previewEmpty}</p>
          )}
        </div>

        <div class="repeat-rule-helper">
          {props.description && <p id={`${id}-description`} class="repeat-rule-description">{props.description}</p>}
          <p id={`${id}-error`} class="repeat-rule-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        </div>
        <p class="repeat-rule-status" role="status">{view.status}</p>
        <input type="hidden" class="repeat-rule-value" name={props.name} value={view.value} disabled={props.disabled} />
        <input type="text" class="repeat-rule-proxy" tabindex={-1} aria-hidden="true" value={view.value} disabled={props.disabled} required={view.behavior === 'native' && props.required && !props.readOnly} />
      </div>
    )
  }
}
