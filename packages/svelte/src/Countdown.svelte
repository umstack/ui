<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import {
    CountdownController,
    formatCountdown,
    type CountdownOptions,
    type CountdownView,
  } from '@umstack/core'
  import type { CountdownProps } from './countdown.js'
  import '@umstack/core/css/countdown'

  let {
    target, now, locale, variant = 'default', size, color, showDays = 'auto',
    showSeconds = true, padZero = true, paused, urgentThresholdMs, labels,
    onTick, onComplete, class: className, ...rest
  }: CountdownProps = $props()

  const options: CountdownOptions = $derived({
    target, now, locale, variant, size, color, showDays, showSeconds,
    padZero, paused, urgentThresholdMs, labels, onTick, onComplete,
  })
  let view = $state<CountdownView>(untrack(() => formatCountdown(options)))
  let announcement = $state('')
  let controller: CountdownController | undefined

  onMount(() => {
    controller = new CountdownController({
      getOptions: () => options,
      onUpdate: (next, announced) => {
        view = next
        if (announced) {
          announcement = options.labels?.completedAnnouncement ?? options.labels?.completed ?? 'Countdown finished'
        }
      },
    })
    controller.connect()
    return () => controller?.disconnect()
  })

  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<div
  {...rest}
  class={['countdown', className]}
  data-variant={variant}
  data-size={size}
  data-color={color}
  data-urgent={view.urgent ? '' : undefined}
  data-completed={view.parts.completed ? '' : undefined}
  data-invalid={view.parts.invalid ? '' : undefined}
>
  <time
    class="countdown-time"
    role="timer"
    datetime={view.isoDuration || undefined}
    aria-label={view.ariaLabel}
  >
    {#if view.parts.invalid || view.parts.completed}
      <span class="countdown-status-text">{view.text}</span>
    {:else}
      {#each view.segments as segment, index (segment.unit)}
        {#if index > 0 && variant === 'default'}
          <span class="countdown-separator" aria-hidden="true">:</span>
        {/if}
        <span class="countdown-segment" data-unit={segment.unit}>
          <span class="countdown-value">{segment.formatted}</span>
          {#if variant !== 'default'}
            <span class="countdown-unit">{segment.label}</span>
          {/if}
        </span>
      {/each}
    {/if}
  </time>
  <span class="countdown-live" aria-live="polite" aria-atomic="true">{announcement}</span>
</div>
