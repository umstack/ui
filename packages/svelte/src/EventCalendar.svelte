<script lang="ts">
  import '@umstack/core/css/event-calendar'
  import { onMount, untrack } from 'svelte'
  import { EventCalendarController } from '@umstack/core'
  import type { EventCalendarOptions } from '@umstack/core'
  import type { EventCalendarProps } from './event-calendar.js'

  let {
    events, view, defaultView, onViewChange, date, defaultDate, onDateChange, today,
    locale, timeZone, firstDayOfWeek, startHour, endHour, stepMinutes,
    label, readOnly, onSelectEvent, onEventMove, labels,
    class: className, 'aria-label': ariaLabel, ...rest
  }: EventCalendarProps = $props()

  let root: HTMLElement
  let controller: EventCalendarController | undefined
  const options: EventCalendarOptions = $derived({
    events, view, defaultView, onViewChange, date, defaultDate, onDateChange, today,
    locale, timeZone, firstDayOfWeek, startHour, endHour, stepMinutes,
    label, readOnly, onSelectEvent, onEventMove, labels,
  })

  onMount(() => {
    controller = new EventCalendarController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<section aria-label={ariaLabel ?? label} {...rest} bind:this={root} class={['event-calendar', className]}></section>
