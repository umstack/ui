<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import {
    RelativeTimeController,
    formatRelativeTime,
    type RelativeTimeOptions,
    type RelativeTimeSnapshot,
  } from '@umstack/core'
  import type { RelativeTimeProps } from './relative-time.js'
  import '@umstack/core/css/relative-time'

  let {
    value, now, locale, style, numeric, dateStyle, timeStyle, timeZone,
    exactFormat, invalidLabel, live = true, disableTooltip,
    class: className, ...rest
  }: RelativeTimeProps = $props()

  const tipId = $props.id()
  let dismissed = $state(false)
  const options: RelativeTimeOptions = $derived({
    value, now, locale, style, numeric, dateStyle, timeStyle, timeZone,
    exactFormat, invalidLabel, live, disableTooltip,
  })
  let snapshot = $state<RelativeTimeSnapshot>(untrack(() => formatRelativeTime(value, options)))
  let controller: RelativeTimeController | undefined
  const hideTooltip = $derived(Boolean(disableTooltip) || !snapshot.valid)

  onMount(() => {
    controller = new RelativeTimeController({
      getOptions: () => options,
      onUpdate: next => { snapshot = next },
    })
    controller.connect()
    return () => controller?.disconnect()
  })

  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<span
  {...rest}
  class={['relative-time-wrapper', className]}
  data-dismissed={dismissed ? '' : undefined}
  onmouseleave={() => { dismissed = false }}
>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <time
    class="relative-time"
    tabindex="0"
    datetime={snapshot.iso || undefined}
    title={snapshot.valid ? snapshot.exact : undefined}
    aria-describedby={hideTooltip ? undefined : tipId}
    data-invalid={snapshot.valid ? undefined : ''}
    onkeydown={event => { if (event.key === 'Escape') dismissed = true }}
    onblur={() => { dismissed = false }}
  >{snapshot.relative}</time>
  {#if !hideTooltip}
    <span id={tipId} role="tooltip" class="relative-time-tooltip">{snapshot.exact}</span>
  {/if}
</span>
