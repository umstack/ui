import { createEffect, createMemo, createSignal, createUniqueId, For, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectWorkingHours, syncWorkingHours, WorkingHoursState } from '@umstack/core'
import type { I18nContextValue, WorkingHoursOptions, WorkingHoursSchedule } from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'
import '@umstack/core/css/working-hours'

export type { WorkingHoursLabels, WorkingHoursSchedule } from '@umstack/core'

type FieldOptions = Omit<WorkingHoursOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface WorkingHoursProps extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'color' | 'children' | 'role' | keyof FieldOptions> {
  name?: string
  onValueChange?: (value: WorkingHoursSchedule) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: WorkingHoursProps, i18n: I18nContextValue): WorkingHoursOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  locale: props.locale,
  firstDayOfWeek: props.firstDayOfWeek,
  allowOvernight: props.allowOvernight,
  maxShiftsPerDay: props.maxShiftsPerDay,
  required: props.required,
  disabled: props.disabled,
  readOnly: props.readOnly,
  label: props.label,
  description: props.description,
  errorMessage: props.errorMessage,
  validationBehavior: props.validationBehavior,
  labels: props.labels,
  i18n: props.i18n ?? i18n,
  ariaLabel: text(props['aria-label']),
  ariaLabelledby: text(props['aria-labelledby']),
  ariaDescribedby: text(props['aria-describedby']),
})

export function WorkingHours(props: WorkingHoursProps) {
  const rest = omit(
    props,
    'value', 'defaultValue', 'locale', 'firstDayOfWeek', 'allowOvernight', 'maxShiftsPerDay',
    'required', 'disabled', 'readOnly', 'label', 'description', 'errorMessage', 'validationBehavior', 'labels', 'i18n',
    'aria-label', 'aria-labelledby', 'aria-describedby', 'name', 'onValueChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-working-hours`
  const contextI18n = useI18n()
  const state = untrack(() => new WorkingHoursState(id, fieldOptions(props, contextI18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, contextI18n()))
    return state.view
  })

  createEffect(view, current => { if (root) syncWorkingHours(root, current) })
  onConnected(flushChanges => connectWorkingHours(root!, state, {
    onValueChange: value => props.onValueChange?.(value),
    render: () => { setVersion(v => v + 1); flushChanges() },
  }))

  return (
    <div
      {...rest}
      ref={node => { root = node; untrack(() => { if (typeof props.ref === 'function') props.ref(node) }) }}
      class={['working-hours', props.class]}
      role="group"
      aria-label={view().groupLabel}
      aria-labelledby={props['aria-labelledby']}
      aria-describedby={view().describedBy}
      aria-disabled={props.disabled ? 'true' : undefined}
      data-disabled={props.disabled ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}><span class="working-hours-label">{props.label}</span></Show>
      <div class="working-hours-days">
        <For each={view().days} keyed={false}>{day => (
          <div class="working-hours-day" data-day={day().day} data-invalid={day().error ? 'true' : undefined}>
            <div class="working-hours-day-head">
              <span class="working-hours-day-name">{day().label}</span>
              <label class="working-hours-closed-toggle">
                <input type="checkbox" data-wh-closed={day().day} checked={day().closed} disabled={view().locked} aria-label={day().closedLabel} />
                <span>{view().closedText}</span>
              </label>
              <div class="working-hours-actions">
                <Show when={day().canAddBreak}>
                  <button type="button" class="working-hours-btn" data-wh-add-break={day().day} aria-label={day().addBreakLabel}>{view().addBreakText}</button>
                </Show>
                <Show when={!view().locked}>
                  <button type="button" class="working-hours-btn" data-wh-copy-open={day().day} aria-label={day().copyLabel} aria-expanded={day().copyOpen ? 'true' : 'false'}>{view().copyText}</button>
                </Show>
              </div>
            </div>
            <Show when={!day().closed}>
              <div class="working-hours-shifts">
                <For each={day().shifts} keyed={false}>{shift => (
                  <div>
                    <div class="working-hours-shift-row">
                      <input type="time" class="working-hours-time" data-wh-time="start" data-wh-day={day().day} data-wh-shift={shift().index} value={shift().start} disabled={props.disabled} readonly={props.readOnly} aria-label={shift().startLabel} />
                      <span class="working-hours-dash" aria-hidden="true">–</span>
                      <input type="time" class="working-hours-time" data-wh-time="end" data-wh-day={day().day} data-wh-shift={shift().index} value={shift().end} disabled={props.disabled} readonly={props.readOnly} aria-label={shift().endLabel} />
                      <Show when={shift().overnight}><span class="working-hours-badge" data-overnight="true">{shift().overnightBadge}</span></Show>
                      <Show when={shift().canRemove}>
                        <button type="button" class="working-hours-btn" data-wh-day={day().day} data-wh-remove-shift={shift().index} aria-label={shift().removeLabel}>×</button>
                      </Show>
                    </div>
                    <Show when={shift().breakAfter}><div class="working-hours-break">{shift().breakAfter}</div></Show>
                  </div>
                )}</For>
              </div>
            </Show>
            <Show when={day().copyOpen}>
              <div class="working-hours-copy-panel">
                <p class="working-hours-copy-title">{day().copyHeading}</p>
                <div class="working-hours-copy-presets">
                  <button type="button" class="working-hours-btn" data-wh-copy-preset="weekdays">{view().copyWeekdaysLabel}</button>
                  <button type="button" class="working-hours-btn" data-wh-copy-preset="weekend">{view().copyWeekendLabel}</button>
                  <button type="button" class="working-hours-btn" data-wh-copy-preset="all">{view().copyAllLabel}</button>
                </div>
                <div class="working-hours-copy-targets">
                  <For each={day().copyTargets} keyed={false}>{target => (
                    <label class="working-hours-copy-option">
                      <input type="checkbox" data-wh-copy-target={target().day} checked={target().checked} />
                      <span>{target().shortLabel}</span>
                    </label>
                  )}</For>
                </div>
                <div class="working-hours-copy-footer">
                  <button type="button" class="working-hours-btn" data-wh-copy-preset="apply">{view().copyApplyLabel}</button>
                  <button type="button" class="working-hours-btn" data-wh-copy-preset="cancel">{view().copyCancelLabel}</button>
                </div>
              </div>
            </Show>
            <Show when={day().error}><p id={day().errorId} class="working-hours-day-error">{day().error}</p></Show>
          </div>
        )}</For>
      </div>
      <div class="working-hours-helper">
        <Show when={props.description}><p id={`${id}-description`} class="working-hours-description">{props.description}</p></Show>
        <p id={`${id}-error`} class="working-hours-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      </div>
      <p class="working-hours-status" role="status">{view().status}</p>
      <input type="hidden" class="working-hours-value" name={props.name} value={view().serialized} disabled={props.disabled} />
      <input type="text" class="working-hours-proxy" tabindex={-1} aria-hidden="true" value={view().serialized} disabled={props.disabled} />
    </div>
  )
}
