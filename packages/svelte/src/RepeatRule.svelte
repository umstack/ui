<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectRepeatRule, RepeatRuleState, syncRepeatRule } from '@umstack/core'
  import type { RepeatRuleOptions } from '@umstack/core'
  import type { RepeatRuleProps } from './repeat-rule.js'
  import { useI18n } from './i18n.svelte.js'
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
    i18n,
    formatSentence,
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
  const contextI18n = useI18n(() => root)
  function fieldOptions(): RepeatRuleOptions {
    return {
      value, defaultValue, startDate, min, max, unavailableDates, isDateUnavailable, previewCount,
      locale, firstDayOfWeek, required, disabled, readOnly, label, description, errorMessage, validationBehavior, labels, i18n: i18n ?? contextI18n.current, formatSentence,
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
    <label class="repeat-rule-field">
      <span class="repeat-rule-field-label">{view.captions.frequency}</span>
      <select class="repeat-rule-select" data-rr-field="freq" aria-label={view.frequencyLabel} value={view.frequency} disabled={view.locked}>
        {#each view.frequencies as item (item.value)}<option value={item.value}>{item.label}</option>{/each}
      </select>
    </label>
    {#if view.editable}
      <label class="repeat-rule-field">
        <span class="repeat-rule-field-label">{view.captions.interval}</span>
        <input type="number" class="repeat-rule-input" data-rr-field="interval" aria-label={view.intervalLabel} min={1} max={999} value={view.intervalText} {disabled} readonly={readOnly} />
      </label>
    {/if}
  </div>

  {#if view.frequency === 'WEEKLY'}
    <div class="repeat-rule-weekdays" role="group" aria-label={view.weekdaysLabel}>
      {#each view.weekdays as wd (wd.code)}
        <button type="button" class="repeat-rule-weekday" data-rr-weekday={wd.code} aria-label={wd.long} aria-pressed={wd.selected} disabled={view.locked}>
          {wd.short}
        </button>
      {/each}
    </div>
  {/if}

  {#if view.frequency === 'MONTHLY'}
    <div class="repeat-rule-row">
      <label class="repeat-rule-field">
        <span class="repeat-rule-field-label">{view.captions.monthlyMode}</span>
        <select class="repeat-rule-select" data-rr-field="monthlyMode" aria-label={view.monthlyModeLabel} value={view.spec.monthlyMode ?? 'monthday'} disabled={view.locked}>
          {#each view.monthlyModes as item (item.value)}<option value={item.value}>{item.label}</option>{/each}
        </select>
      </label>
      {#if view.spec.monthlyMode !== 'weekday'}
        <label class="repeat-rule-field">
          <span class="repeat-rule-field-label">{view.captions.dayOfMonth}</span>
          <select class="repeat-rule-select" data-rr-field="byMonthDay" aria-label={view.dayOfMonthLabel} value={String(view.spec.byMonthDay ?? 1)} disabled={view.locked}>
            {#each view.monthDays as item (item.value)}<option value={String(item.value)}>{item.label}</option>{/each}
          </select>
        </label>
      {:else}
        <label class="repeat-rule-field">
          <span class="repeat-rule-field-label">{view.captions.ordinal}</span>
          <select class="repeat-rule-select" data-rr-field="monthlyOrdinal" aria-label={view.ordinalLabel} value={String(view.spec.monthlyOrdinal ?? 1)} disabled={view.locked}>
            {#each view.ordinals as item (item.value)}<option value={String(item.value)}>{item.label}</option>{/each}
          </select>
        </label>
        <label class="repeat-rule-field">
          <span class="repeat-rule-field-label">{view.captions.weekday}</span>
          <select class="repeat-rule-select" data-rr-field="monthlyWeekday" aria-label={view.weekdayLabel} value={view.spec.monthlyWeekday ?? 'MO'} disabled={view.locked}>
            {#each view.weekdays as wd (wd.code)}<option value={wd.code}>{wd.long}</option>{/each}
          </select>
        </label>
      {/if}
    </div>
  {/if}

  {#if view.frequency === 'YEARLY'}
    <div class="repeat-rule-row">
      <label class="repeat-rule-field">
        <span class="repeat-rule-field-label">{view.captions.month}</span>
        <select class="repeat-rule-select" data-rr-field="byMonth" aria-label={view.monthLabel} value={String(view.spec.byMonth ?? 1)} disabled={view.locked}>
          {#each view.months as item (item.value)}<option value={String(item.value)}>{item.label}</option>{/each}
        </select>
      </label>
      <label class="repeat-rule-field">
        <span class="repeat-rule-field-label">{view.captions.dayOfMonth}</span>
        <select class="repeat-rule-select" data-rr-field="byMonthDay" aria-label={view.dayOfMonthLabel} value={String(view.spec.byMonthDay ?? 1)} disabled={view.locked}>
          {#each view.monthDays as item (item.value)}<option value={String(item.value)}>{item.label}</option>{/each}
        </select>
      </label>
    </div>
  {/if}

  {#if view.editable}
    <div class="repeat-rule-row">
      <label class="repeat-rule-field">
        <span class="repeat-rule-field-label">{view.captions.ends}</span>
        <select class="repeat-rule-select" data-rr-field="endMode" aria-label={view.endsLabel} value={view.spec.endMode} disabled={view.locked}>
          {#each view.endModes as item (item.value)}<option value={item.value}>{item.label}</option>{/each}
        </select>
      </label>
      {#if view.spec.endMode === 'until'}
        <label class="repeat-rule-field">
          <span class="repeat-rule-field-label">{view.captions.untilDate}</span>
          <input type="date" class="repeat-rule-input" data-rr-field="until" aria-label={view.untilDateLabel} min={view.minUntil} max={view.maxUntil} value={view.untilText} {disabled} readonly={readOnly} />
        </label>
      {/if}
      {#if view.spec.endMode === 'count'}
        <label class="repeat-rule-field">
          <span class="repeat-rule-field-label">{view.captions.occurrences}</span>
          <input type="number" class="repeat-rule-input" data-rr-field="count" aria-label={view.occurrencesLabel} min={1} max={9999} value={view.countText} {disabled} readonly={readOnly} />
        </label>
      {/if}
    </div>
  {/if}

  {#if view.sentence}<p class="repeat-rule-summary">{view.sentence}</p>{/if}

  {#if view.editable}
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
  {/if}

  <div class="repeat-rule-helper">
    {#if description}<p id={`${id}-description`} class="repeat-rule-description">{description}</p>{/if}
    <p id={`${id}-error`} class="repeat-rule-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  </div>
  <p class="repeat-rule-status" role="status">{view.status}</p>
  <input type="hidden" class="repeat-rule-value" {name} value={view.value} {disabled} />
  <input type="text" class="repeat-rule-proxy" tabindex={-1} aria-hidden="true" value={view.value} {disabled} required={view.behavior === 'native' && required && !readOnly} />
</div>
