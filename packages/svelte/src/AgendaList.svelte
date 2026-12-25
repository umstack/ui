<script lang="ts">
  import '@umstack/core/css/agenda-list'
  import { onMount, untrack } from 'svelte'
  import { AgendaListController } from '@umstack/core'
  import type { AgendaListOptions } from '@umstack/core'
  import type { AgendaListProps } from './agenda-list.js'

  let {
    events, startDate, endDate, showEmptyDays, today, locale, timeZone,
    headingLevel, label, readOnly, onSelectEvent, onEventMove, labels,
    class: className, 'aria-label': ariaLabel, ...rest
  }: AgendaListProps = $props()

  let root: HTMLElement
  let controller: AgendaListController | undefined
  const options: AgendaListOptions = $derived({
    events, startDate, endDate, showEmptyDays, today, locale, timeZone,
    headingLevel, label, readOnly, onSelectEvent, onEventMove, labels,
  })

  onMount(() => {
    controller = new AgendaListController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<section aria-label={ariaLabel ?? label} {...rest} bind:this={root} class={['agenda-list', className]}></section>
