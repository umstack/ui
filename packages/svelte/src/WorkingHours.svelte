<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectWorkingHours, syncWorkingHours, WorkingHoursState } from '@umstack/core'
  import type { WorkingHoursOptions } from '@umstack/core'
  import type { WorkingHoursProps } from './working-hours.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/working-hours'

  let {
    value,
    defaultValue,
    locale,
    firstDayOfWeek,
    allowOvernight,
    maxShiftsPerDay,
    required,
    disabled,
    readOnly,
    label,
    description,
    errorMessage,
    validationBehavior,
    labels,
    i18n,
    name,
    onValueChange,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: WorkingHoursProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-working-hours`
  const contextI18n = useI18n(() => root)
  function fieldOptions(): WorkingHoursOptions {
    return {
      value, defaultValue, locale, firstDayOfWeek, allowOvernight, maxShiftsPerDay,
      required, disabled, readOnly, label, description, errorMessage, validationBehavior, labels, i18n: i18n ?? contextI18n.current,
      ariaLabel: ariaLabel ?? undefined, ariaLabelledby: ariaLabelledby ?? undefined, ariaDescribedby: ariaDescribedby ?? undefined,
    }
  }

  const fieldState = new WorkingHoursState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => { if (root) syncWorkingHours(root, view) })
  onMount(() => connectWorkingHours(root!, fieldState, {
    onValueChange: next => onValueChange?.(next),
    render: () => { version++ },
  }))
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('working-hours', className as string | undefined)}
  role="group"
  aria-label={view.groupLabel}
  aria-labelledby={ariaLabelledby}
  aria-describedby={view.describedBy}
  aria-disabled={disabled || undefined}
  data-disabled={disabled ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}<span class="working-hours-label">{label}</span>{/if}
  <div class="working-hours-days">
    {#each view.days as day (day.day)}
      <div class="working-hours-day" data-day={day.day} data-invalid={day.error ? 'true' : undefined}>
        <div class="working-hours-day-head">
          <span class="working-hours-day-name">{day.label}</span>
          <label class="working-hours-closed-toggle">
            <input type="checkbox" data-wh-closed={day.day} checked={day.closed} disabled={view.locked} aria-label={day.closedLabel} />
            <span>{view.closedText}</span>
          </label>
          <div class="working-hours-actions">
            {#if day.canAddBreak}
              <button type="button" class="working-hours-btn" data-wh-add-break={day.day} aria-label={day.addBreakLabel}>{view.addBreakText}</button>
            {/if}
            {#if !view.locked}
              <button type="button" class="working-hours-btn" data-wh-copy-open={day.day} aria-label={day.copyLabel} aria-expanded={day.copyOpen}>{view.copyText}</button>
            {/if}
          </div>
        </div>
        {#if !day.closed}
          <div class="working-hours-shifts">
            {#each day.shifts as shift (shift.index)}
              <div>
                <div class="working-hours-shift-row">
                  <input type="time" class="working-hours-time" data-wh-time="start" data-wh-day={day.day} data-wh-shift={shift.index} value={shift.start} {disabled} readonly={readOnly} aria-label={shift.startLabel} />
                  <span class="working-hours-dash" aria-hidden="true">–</span>
                  <input type="time" class="working-hours-time" data-wh-time="end" data-wh-day={day.day} data-wh-shift={shift.index} value={shift.end} {disabled} readonly={readOnly} aria-label={shift.endLabel} />
                  {#if shift.overnight}<span class="working-hours-badge" data-overnight="true">{shift.overnightBadge}</span>{/if}
                  {#if shift.canRemove}
                    <button type="button" class="working-hours-btn" data-wh-day={day.day} data-wh-remove-shift={shift.index} aria-label={shift.removeLabel}>×</button>
                  {/if}
                </div>
                {#if shift.breakAfter}<div class="working-hours-break">{shift.breakAfter}</div>{/if}
              </div>
            {/each}
          </div>
        {/if}
        {#if day.copyOpen}
          <div class="working-hours-copy-panel">
            <p class="working-hours-copy-title">{day.copyHeading}</p>
            <div class="working-hours-copy-presets">
              <button type="button" class="working-hours-btn" data-wh-copy-preset="weekdays">{view.copyWeekdaysLabel}</button>
              <button type="button" class="working-hours-btn" data-wh-copy-preset="weekend">{view.copyWeekendLabel}</button>
              <button type="button" class="working-hours-btn" data-wh-copy-preset="all">{view.copyAllLabel}</button>
            </div>
            <div class="working-hours-copy-targets">
              {#each day.copyTargets as target (target.day)}
                <label class="working-hours-copy-option">
                  <input type="checkbox" data-wh-copy-target={target.day} checked={target.checked} />
                  <span>{target.shortLabel}</span>
                </label>
              {/each}
            </div>
            <div class="working-hours-copy-footer">
              <button type="button" class="working-hours-btn" data-wh-copy-preset="apply">{view.copyApplyLabel}</button>
              <button type="button" class="working-hours-btn" data-wh-copy-preset="cancel">{view.copyCancelLabel}</button>
            </div>
          </div>
        {/if}
        {#if day.error}<p id={day.errorId} class="working-hours-day-error">{day.error}</p>{/if}
      </div>
    {/each}
  </div>
  <div class="working-hours-helper">
    {#if description}<p id={`${id}-description`} class="working-hours-description">{description}</p>{/if}
    <p id={`${id}-error`} class="working-hours-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  </div>
  <p class="working-hours-status" role="status">{view.status}</p>
  <input type="hidden" class="working-hours-value" {name} value={view.serialized} {disabled} />
  <input type="text" class="working-hours-proxy" tabindex={-1} aria-hidden="true" value={view.serialized} {disabled} />
</div>
