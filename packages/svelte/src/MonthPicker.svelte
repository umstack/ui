<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectMonthPicker, MonthPickerState, syncMonthPicker } from '@umstack/core'
  import type { MonthPickerOptions } from '@umstack/core'
  import type { MonthPickerProps } from './month-picker.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/month-picker'

  let {
    value,
    defaultValue,
    focusedValue,
    defaultFocusedValue,
    min,
    max,
    unavailableMonths,
    isMonthUnavailable,
    locale,
    today,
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
  }: MonthPickerProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-month-picker`
  const contextI18n = useI18n(() => root)
  function fieldOptions(): MonthPickerOptions {
    return {
      value, defaultValue, focusedValue, defaultFocusedValue, min, max, unavailableMonths, isMonthUnavailable,
      locale, today, clearable, required, disabled, readOnly, label, description, errorMessage, validationBehavior, labels, i18n: i18n ?? contextI18n.current,
      ariaLabel: ariaLabel ?? undefined, ariaLabelledby: ariaLabelledby ?? undefined, ariaDescribedby: ariaDescribedby ?? undefined,
    }
  }

  const fieldState = new MonthPickerState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => { if (root) syncMonthPicker(root, view) })
  onMount(() => connectMonthPicker(root!, fieldState, {
    onValueChange: next => onValueChange?.(next),
    onFocusChange: next => onFocusChange?.(next),
    render: () => { version++ },
  }))
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('month-picker', className as string | undefined)}
  role="group"
  aria-label={view.groupLabel}
  aria-labelledby={ariaLabelledby}
  aria-describedby={view.describedBy}
  aria-disabled={disabled || undefined}
  data-color={color}
  data-disabled={disabled ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}<span class="month-picker-label">{label}</span>{/if}
  <div class="month-picker-header">
    <button type="button" class="month-picker-nav" data-month-nav="-1" aria-label={view.previousYearLabel} disabled={view.previousDisabled}>‹</button>
    <input type="number" class="month-picker-year" aria-label={view.yearLabel} min={view.minYear} max={view.maxYear} value={String(view.year)} {disabled} />
    <button type="button" class="month-picker-nav" data-month-nav="1" aria-label={view.nextYearLabel} disabled={view.nextDisabled}>›</button>
  </div>
  <table class="month-picker-grid" role="grid" aria-label={view.gridLabel} aria-readonly={readOnly || undefined}>
    <tbody>
      {#each view.rows as row, rowIndex (rowIndex)}
        <tr>
          {#each row as cell (cell.value)}
            <td aria-selected={cell.selected}>
              <button
                type="button"
                class="month-picker-cell"
                data-month={cell.value}
                tabindex={cell.focused && !cell.disabled ? 0 : -1}
                disabled={cell.disabled}
                aria-disabled={cell.disabled || cell.unavailable || undefined}
                aria-label={cell.label}
                aria-current={cell.current ? 'date' : undefined}
                data-selected={cell.selected ? 'true' : undefined}
                data-current={cell.current ? 'true' : undefined}
                data-unavailable={cell.unavailable ? 'true' : undefined}
              >{cell.text}</button>
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
  {#if view.canClear}
    <div class="month-picker-footer">
      <button type="button" class="month-picker-clear" data-month-clear="">{view.clearLabel}</button>
    </div>
  {/if}
  <div class="month-picker-helper">
    {#if description}<p id={`${id}-description`} class="month-picker-description">{description}</p>{/if}
    <p id={`${id}-error`} class="month-picker-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  </div>
  <p class="month-picker-status" role="status">{view.status}</p>
  <input type="hidden" class="month-picker-value" {name} value={view.value} {disabled} />
  <input type="text" class="month-picker-proxy" tabindex={-1} aria-hidden="true" value={view.value} {disabled} required={view.behavior === 'native' && required && !readOnly} />
</div>
