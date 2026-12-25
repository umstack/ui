import { createEffect, createMemo, createSignal, createUniqueId, flush, For, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectRepeatRule, RepeatRuleState, syncRepeatRule } from '@umstack/core'
import type { RepeatRuleOptions, SemanticColor } from '@umstack/core'
import '@umstack/core/css/repeat-rule'

export type { RepeatRuleLabels } from '@umstack/core'

type FieldOptions = Omit<RepeatRuleOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface RepeatRuleProps extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'color' | 'children' | 'role' | keyof FieldOptions> {
  color?: SemanticColor
  name?: string
  onValueChange?: (value: string) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: RepeatRuleProps): RepeatRuleOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  startDate: props.startDate,
  min: props.min,
  max: props.max,
  unavailableDates: props.unavailableDates,
  isDateUnavailable: props.isDateUnavailable,
  previewCount: props.previewCount,
  locale: props.locale,
  firstDayOfWeek: props.firstDayOfWeek,
  required: props.required,
  disabled: props.disabled,
  readOnly: props.readOnly,
  label: props.label,
  description: props.description,
  errorMessage: props.errorMessage,
  validationBehavior: props.validationBehavior,
  labels: props.labels,
  ariaLabel: text(props['aria-label']),
  ariaLabelledby: text(props['aria-labelledby']),
  ariaDescribedby: text(props['aria-describedby']),
})

export function RepeatRule(props: RepeatRuleProps) {
  const rest = omit(
    props,
    'value', 'defaultValue', 'startDate', 'min', 'max', 'unavailableDates', 'isDateUnavailable', 'previewCount',
    'locale', 'firstDayOfWeek', 'required', 'disabled', 'readOnly', 'label', 'description', 'errorMessage', 'validationBehavior', 'labels',
    'aria-label', 'aria-labelledby', 'aria-describedby', 'color', 'name', 'onValueChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-repeat-rule`
  const state = untrack(() => new RepeatRuleState(id, fieldOptions(props)))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props))
    return state.view
  })

  createEffect(view, current => { if (root) syncRepeatRule(root, current) })
  onSettled(() => connectRepeatRule(root!, state, {
    onValueChange: value => props.onValueChange?.(value),
    render: () => { setVersion(v => v + 1); flush() },
  }))

  return (
    <div
      {...rest}
      ref={node => { root = node; untrack(() => { if (typeof props.ref === 'function') props.ref(node) }) }}
      class={['repeat-rule', props.class]}
      role="group"
      aria-label={view().groupLabel}
      aria-labelledby={props['aria-labelledby']}
      aria-describedby={view().describedBy}
      aria-disabled={props.disabled ? 'true' : undefined}
      data-color={props.color ?? 'primary'}
      data-disabled={props.disabled ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}><span class="repeat-rule-label">{props.label}</span></Show>
      <div class="repeat-rule-row">
        <select class="repeat-rule-select" data-rr-field="freq" aria-label={view().frequencyLabel} value={view().spec.freq} disabled={view().locked}>
          <For each={view().frequencies}>{item => <option value={item.value}>{item.label}</option>}</For>
        </select>
        <input type="number" class="repeat-rule-input" data-rr-field="interval" aria-label={view().intervalLabel} min={1} max={999} value={String(view().spec.interval)} disabled={props.disabled} readonly={props.readOnly} />
      </div>

      <Show when={view().spec.freq === 'WEEKLY'}>
        <div class="repeat-rule-weekdays" role="group" aria-label={view().weekdaysLabel}>
          <For each={view().weekdays}>{wd => (
            <button type="button" class="repeat-rule-weekday" data-rr-weekday={wd.code} aria-label={wd.long} aria-pressed={wd.selected ? 'true' : 'false'} disabled={view().locked}>
              {wd.short}
            </button>
          )}</For>
        </div>
      </Show>

      <Show when={view().spec.freq === 'MONTHLY'}>
        <div class="repeat-rule-row">
          <select class="repeat-rule-select" data-rr-field="monthlyMode" aria-label={view().monthlyModeLabel} value={view().spec.monthlyMode ?? 'monthday'} disabled={view().locked}>
            <For each={view().monthlyModes}>{item => <option value={item.value}>{item.label}</option>}</For>
          </select>
          <Show when={view().spec.monthlyMode !== 'weekday'} fallback={
            <>
              <select class="repeat-rule-select" data-rr-field="monthlyOrdinal" aria-label={view().ordinalLabel} value={String(view().spec.monthlyOrdinal ?? 1)} disabled={view().locked}>
                <For each={view().ordinals}>{item => <option value={String(item.value)}>{item.label}</option>}</For>
              </select>
              <select class="repeat-rule-select" data-rr-field="monthlyWeekday" aria-label={view().weekdayLabel} value={view().spec.monthlyWeekday ?? 'MO'} disabled={view().locked}>
                <For each={view().weekdays}>{wd => <option value={wd.code}>{wd.long}</option>}</For>
              </select>
            </>
          }>
            <select class="repeat-rule-select" data-rr-field="byMonthDay" aria-label={view().dayOfMonthLabel} value={String(view().spec.byMonthDay ?? 1)} disabled={view().locked}>
              <For each={view().monthDays}>{item => <option value={String(item.value)}>{item.label}</option>}</For>
            </select>
          </Show>
        </div>
      </Show>

      <Show when={view().spec.freq === 'YEARLY'}>
        <div class="repeat-rule-row">
          <select class="repeat-rule-select" data-rr-field="byMonth" aria-label={view().monthLabel} value={String(view().spec.byMonth ?? 1)} disabled={view().locked}>
            <For each={view().months}>{item => <option value={String(item.value)}>{item.label}</option>}</For>
          </select>
          <select class="repeat-rule-select" data-rr-field="byMonthDay" aria-label={view().dayOfMonthLabel} value={String(view().spec.byMonthDay ?? 1)} disabled={view().locked}>
            <For each={view().monthDays}>{item => <option value={String(item.value)}>{item.label}</option>}</For>
          </select>
        </div>
      </Show>

      <div class="repeat-rule-row">
        <select class="repeat-rule-select" data-rr-field="endMode" aria-label={view().endsLabel} value={view().spec.endMode} disabled={view().locked}>
          <For each={view().endModes}>{item => <option value={item.value}>{item.label}</option>}</For>
        </select>
        <Show when={view().spec.endMode === 'until'}>
          <input type="date" class="repeat-rule-input" data-rr-field="until" aria-label={view().untilDateLabel} min={view().minUntil} max={view().maxUntil} value={view().spec.until ?? ''} disabled={props.disabled} readonly={props.readOnly} />
        </Show>
        <Show when={view().spec.endMode === 'count'}>
          <input type="number" class="repeat-rule-input" data-rr-field="count" aria-label={view().occurrencesLabel} min={1} max={9999} value={String(view().spec.count ?? 5)} disabled={props.disabled} readonly={props.readOnly} />
        </Show>
      </div>

      <Show when={view().sentence}><p class="repeat-rule-summary" aria-live="polite">{view().sentence}</p></Show>

      <div class="repeat-rule-preview-box">
        <p class="repeat-rule-preview-heading">{view().previewHeading}</p>
        <Show when={view().preview.length > 0} fallback={<p class="repeat-rule-preview-empty">{view().previewEmpty}</p>}>
          <ol class="repeat-rule-preview">
            <For each={view().preview}>{item => (
              <li class="repeat-rule-preview-item" data-unavailable={item.unavailable ? 'true' : undefined}>
                <time datetime={item.value}>{item.text}</time>
                <Show when={item.unavailable}><span class="repeat-rule-preview-badge">{view().unavailableBadge}</span></Show>
              </li>
            )}</For>
          </ol>
        </Show>
      </div>

      <div class="repeat-rule-helper">
        <Show when={props.description}><p id={`${id}-description`} class="repeat-rule-description">{props.description}</p></Show>
        <p id={`${id}-error`} class="repeat-rule-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      </div>
      <p class="repeat-rule-status" role="status">{view().status}</p>
      <input type="hidden" class="repeat-rule-value" name={props.name} value={view().value} disabled={props.disabled} />
      <input type="text" class="repeat-rule-proxy" tabindex={-1} aria-hidden="true" value={view().value} disabled={props.disabled} required={view().behavior === 'native' && props.required && !props.readOnly} />
    </div>
  )
}
