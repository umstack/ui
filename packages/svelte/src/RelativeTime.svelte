<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import {
    RelativeTimeController,
    initialRelativeTime,
    type RelativeTimeOptions,
    type RelativeTimeSnapshot,
  } from '@umstack/core'
  import type { RelativeTimeProps } from './relative-time.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/relative-time'

  let {
    value, now, locale, styleFormat, numeric, dateStyle, timeStyle, timeZone,
    exactFormat, invalidLabel, live = true, disableTooltip, i18n: propsI18n,
    class: className, ...rest
  }: RelativeTimeProps = $props()

  const tipId = $props.id()
  let dismissed = $state(false)
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  const options: RelativeTimeOptions = $derived({
    value, now, locale, styleFormat, numeric, dateStyle, timeStyle, timeZone,
    exactFormat, invalidLabel, live, disableTooltip, i18n,
  })
  let snapshot = $state.raw<RelativeTimeSnapshot>(untrack(() => initialRelativeTime(value, options)))
  let controller: RelativeTimeController | undefined
  const showTooltip = $derived(!disableTooltip && snapshot.valid)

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
    tabindex={showTooltip ? 0 : undefined}
    datetime={snapshot.iso || undefined}
    title={disableTooltip && snapshot.valid ? snapshot.exact : undefined}
    aria-describedby={showTooltip ? tipId : undefined}
    data-invalid={snapshot.valid ? undefined : ''}
    onkeydown={event => { if (event.key === 'Escape') dismissed = true }}
    onblur={() => { dismissed = false }}
  >{snapshot.relative}</time>
  {#if showTooltip}
    <span id={tipId} role="tooltip" class="relative-time-tooltip">{snapshot.exact}</span>
  {/if}
</span>
