<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectWeekPicker, syncWeekPicker, WeekPickerState } from '@umstack/core'
  import type { WeekPickerOptions } from '@umstack/core'
  import type { WeekPickerProps } from './week-picker.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/week-picker'

  let {
    value,
    defaultValue,
    focusedValue,
    defaultFocusedValue,
    min,
    max,
    unavailableWeeks,
    isWeekUnavailable,
    locale,
    today,
    firstDayOfWeek,
    fixedWeeks,
    clearable,
    required,
    disabled,
    readOnly,
    label,
    description,
    errorMessage,
    validationBehavior,
    labels,
    i18n,
    color = 'primary',
    name,
    onValueChange,
    onFocusChange,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: WeekPickerProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-week-picker`
  const contextI18n = useI18n(() => root)
  function fieldOptions(): WeekPickerOptions {
    return {
      value, defaultValue, focusedValue, defaultFocusedValue, min, max, unavailableWeeks, isWeekUnavailable,
      locale, today, firstDayOfWeek, fixedWeeks, clearable, required, disabled, readOnly, label, description, errorMessage,
      validationBehavior, labels, i18n: i18n ?? contextI18n.current,
      ariaLabel: ariaLabel ?? undefined, ariaLabelledby: ariaLabelledby ?? undefined, ariaDescribedby: ariaDescribedby ?? undefined,
    }
  }

  const fieldState = new WeekPickerState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => { if (root) syncWeekPicker(root, view) })
  onMount(() => connectWeekPicker(root!, fieldState, {
    onValueChange: next => onValueChange?.(next),
    onFocusChange: next => onFocusChange?.(next),
    render: () => { version++ },
  }))
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('week-picker', className as string | undefined)}
  role="group"
  aria-label={view.groupLabel}
  aria-labelledby={ariaLabelledby}
  aria-describedby={view.describedBy}
  aria-disabled={disabled || undefined}
  data-color={color}
  data-disabled={disabled ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}<span class="week-picker-label">{label}</span>{/if}
  <div class="week-picker-header">
    <button type="button" class="week-picker-nav" data-week-nav="-1" aria-label={view.previousMonthLabel} disabled={view.previousDisabled}>‹</button>
    <div class="week-picker-title" aria-live="polite" aria-atomic="true">{view.title}</div>
    <button type="button" class="week-picker-nav" data-week-nav="1" aria-label={view.nextMonthLabel} disabled={view.nextDisabled}>›</button>
  </div>
  <table class="week-picker-grid" role="grid" aria-label={view.title} aria-readonly={readOnly || undefined}>
    <thead>
      <tr>
        <th scope="col" class="week-picker-week-col">{view.weekHeader}</th>
        {#each view.weekdays as wd, index (index)}
          <th scope="col" abbr={wd.long}>{wd.short}</th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each view.rows as row, rowIndex (rowIndex)}
        <tr>
          <th scope="row" class="week-picker-week-col">
            <button
              type="button"
              class="week-picker-week-btn"
              data-week-row={row.week}
              tabindex={-1}
              aria-label={row.weekLabel}
              disabled={row.disabled}
              aria-disabled={row.disabled || row.unavailable || undefined}
              data-selected={row.selected ? 'true' : undefined}
              data-unavailable={row.unavailable ? 'true' : undefined}
            >{row.weekText}</button>
          </th>
          {#each row.days as day (day.date)}
            <td aria-selected={day.selected}>
              <button
                type="button"
                class="week-picker-day"
                data-week-date={day.date}
                data-week={day.week}
                tabindex={day.focused && !day.disabled ? 0 : -1}
                disabled={day.disabled}
                aria-disabled={day.disabled || day.unavailable || undefined}
                aria-label={day.label}
                aria-current={day.today ? 'date' : undefined}
                data-selected={day.selected ? 'true' : undefined}
                data-today={day.today ? 'true' : undefined}
                data-outside={day.outside ? 'true' : undefined}
                data-unavailable={day.unavailable ? 'true' : undefined}
              >{day.text}</button>
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
  {#if view.summary || view.canClear}
    <div class="week-picker-footer">
      <span class="week-picker-summary">{view.summary}</span>
      {#if view.canClear}
        <button type="button" class="week-picker-clear" data-week-clear="">{view.clearLabel}</button>
      {/if}
    </div>
  {/if}
  <div class="week-picker-helper">
    {#if description}<p id={`${id}-description`} class="week-picker-description">{description}</p>{/if}
    <p id={`${id}-error`} class="week-picker-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  </div>
  <p class="week-picker-status" role="status">{view.status}</p>
  <input type="hidden" class="week-picker-value" {name} value={view.value} {disabled} />
  <input type="text" class="week-picker-proxy" tabindex={-1} aria-hidden="true" value={view.value} {disabled} required={view.behavior === 'native' && required && !readOnly} />
</div>
