<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectRepeatRule, RepeatRuleState, syncRepeatRule } from '@umstack/core'
  import type { RepeatRuleOptions } from '@umstack/core'
  import type { RepeatRuleProps } from './repeat-rule.js'
  import '@umstack/core/css/repeat-rule'

  let {
    value,
    defaultValue,
    startDate,
    min,
    max,
    unavailableDates,
    isDateUnavailable,
    previewCount,
    locale,
    firstDayOfWeek,
    required,
    disabled,
    readOnly,
    label,
    description,
    errorMessage,
    validationBehavior,
    labels,
    color = 'primary',
    name,
    onValueChange,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: RepeatRuleProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-repeat-rule`
  function fieldOptions(): RepeatRuleOptions {
    return {
      value, defaultValue, startDate, min, max, unavailableDates, isDateUnavailable, previewCount,
      locale, firstDayOfWeek, required, disabled, readOnly, label, description, errorMessage, validationBehavior, labels,
      ariaLabel: ariaLabel ?? undefined, ariaLabelledby: ariaLabelledby ?? undefined, ariaDescribedby: ariaDescribedby ?? undefined,
    }
  }

  const fieldState = new RepeatRuleState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => { if (root) syncRepeatRule(root, view) })
  onMount(() => connectRepeatRule(root!, fieldState, {
    onValueChange: next => onValueChange?.(next),
    render: () => { version++ },
  }))
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('repeat-rule', className as string | undefined)}
  role="group"
  aria-label={view.groupLabel}
  aria-labelledby={ariaLabelledby}
  aria-describedby={view.describedBy}
  aria-disabled={disabled || undefined}
  data-color={color}
  data-disabled={disabled ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}<span class="repeat-rule-label">{label}</span>{/if}
  <div class="repeat-rule-row">
    <select class="repeat-rule-select" data-rr-field="freq" aria-label={view.frequencyLabel} value={view.spec.freq} disabled={view.locked}>
      {#each view.frequencies as item (item.value)}<option value={item.value}>{item.label}</option>{/each}
    </select>
    <input type="number" class="repeat-rule-input" data-rr-field="interval" aria-label={view.intervalLabel} min={1} max={999} value={String(view.spec.interval)} {disabled} readonly={readOnly} />
  </div>

  {#if view.spec.freq === 'WEEKLY'}
    <div class="repeat-rule-weekdays" role="group" aria-label={view.weekdaysLabel}>
      {#each view.weekdays as wd (wd.code)}
        <button type="button" class="repeat-rule-weekday" data-rr-weekday={wd.code} aria-label={wd.long} aria-pressed={wd.selected} disabled={view.locked}>
          {wd.short}
        </button>
      {/each}
    </div>
  {/if}

  {#if view.spec.freq === 'MONTHLY'}
    <div class="repeat-rule-row">
      <select class="repeat-rule-select" data-rr-field="monthlyMode" aria-label={view.monthlyModeLabel} value={view.spec.monthlyMode ?? 'monthday'} disabled={view.locked}>
        {#each view.monthlyModes as item (item.value)}<option value={item.value}>{item.label}</option>{/each}
      </select>
      {#if view.spec.monthlyMode !== 'weekday'}
        <select class="repeat-rule-select" data-rr-field="byMonthDay" aria-label={view.dayOfMonthLabel} value={String(view.spec.byMonthDay ?? 1)} disabled={view.locked}>
          {#each view.monthDays as item (item.value)}<option value={String(item.value)}>{item.label}</option>{/each}
        </select>
      {:else}
        <select class="repeat-rule-select" data-rr-field="monthlyOrdinal" aria-label={view.ordinalLabel} value={String(view.spec.monthlyOrdinal ?? 1)} disabled={view.locked}>
          {#each view.ordinals as item (item.value)}<option value={String(item.value)}>{item.label}</option>{/each}
        </select>
        <select class="repeat-rule-select" data-rr-field="monthlyWeekday" aria-label={view.weekdayLabel} value={view.spec.monthlyWeekday ?? 'MO'} disabled={view.locked}>
          {#each view.weekdays as wd (wd.code)}<option value={wd.code}>{wd.long}</option>{/each}
        </select>
      {/if}
    </div>
  {/if}

  {#if view.spec.freq === 'YEARLY'}
    <div class="repeat-rule-row">
      <select class="repeat-rule-select" data-rr-field="byMonth" aria-label={view.monthLabel} value={String(view.spec.byMonth ?? 1)} disabled={view.locked}>
        {#each view.months as item (item.value)}<option value={String(item.value)}>{item.label}</option>{/each}
      </select>
      <select class="repeat-rule-select" data-rr-field="byMonthDay" aria-label={view.dayOfMonthLabel} value={String(view.spec.byMonthDay ?? 1)} disabled={view.locked}>
        {#each view.monthDays as item (item.value)}<option value={String(item.value)}>{item.label}</option>{/each}
      </select>
    </div>
  {/if}

  <div class="repeat-rule-row">
    <select class="repeat-rule-select" data-rr-field="endMode" aria-label={view.endsLabel} value={view.spec.endMode} disabled={view.locked}>
      {#each view.endModes as item (item.value)}<option value={item.value}>{item.label}</option>{/each}
    </select>
    {#if view.spec.endMode === 'until'}
      <input type="date" class="repeat-rule-input" data-rr-field="until" aria-label={view.untilDateLabel} min={view.minUntil} max={view.maxUntil} value={view.spec.until ?? ''} {disabled} readonly={readOnly} />
    {/if}
    {#if view.spec.endMode === 'count'}
      <input type="number" class="repeat-rule-input" data-rr-field="count" aria-label={view.occurrencesLabel} min={1} max={9999} value={String(view.spec.count ?? 5)} {disabled} readonly={readOnly} />
    {/if}
  </div>

  {#if view.sentence}<p class="repeat-rule-summary" aria-live="polite">{view.sentence}</p>{/if}

  <div class="repeat-rule-preview-box">
    <p class="repeat-rule-preview-heading">{view.previewHeading}</p>
    {#if view.preview.length}
      <ol class="repeat-rule-preview">
        {#each view.preview as item (item.value)}
          <li class="repeat-rule-preview-item" data-unavailable={item.unavailable ? 'true' : undefined}>
            <time datetime={item.value}>{item.text}</time>
            {#if item.unavailable}<span class="repeat-rule-preview-badge">{view.unavailableBadge}</span>{/if}
          </li>
        {/each}
      </ol>
    {:else}
      <p class="repeat-rule-preview-empty">{view.previewEmpty}</p>
    {/if}
  </div>

  <div class="repeat-rule-helper">
    {#if description}<p id={`${id}-description`} class="repeat-rule-description">{description}</p>{/if}
    <p id={`${id}-error`} class="repeat-rule-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  </div>
  <p class="repeat-rule-status" role="status">{view.status}</p>
  <input type="hidden" class="repeat-rule-value" {name} value={view.value} {disabled} />
  <input type="text" class="repeat-rule-proxy" tabindex={-1} aria-hidden="true" value={view.value} {disabled} required={view.behavior === 'native' && required && !readOnly} />
</div>
