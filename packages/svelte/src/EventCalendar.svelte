<script lang="ts">
  import '@umstack/core/css/dropdown'
  import '@umstack/core/css/event-calendar'
  import { onMount, untrack } from 'svelte'
  import { EventCalendarController } from '@umstack/core'
  import type { EventCalendarOptions } from '@umstack/core'
  import type { EventCalendarProps } from './event-calendar.js'
  import { useI18n } from './i18n.svelte.js'

  let {
    events, view, defaultView, onViewChange, date, defaultDate, onDateChange, today,
    locale, timeZone, firstDayOfWeek, showWeekNumbers, startHour, endHour, stepMinutes,
    label, readOnly, onSelectEvent, onEventMove, labels, i18n,
    class: className, 'aria-label': ariaLabel, ...rest
  }: EventCalendarProps = $props()

  let root: HTMLElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  let controller: EventCalendarController | undefined
  const options: EventCalendarOptions = $derived({
    events, view, defaultView, onViewChange, date, defaultDate, onDateChange, today,
    locale, timeZone, firstDayOfWeek, showWeekNumbers, startHour, endHour, stepMinutes,
    label, readOnly, onSelectEvent, onEventMove, labels, i18n: i18n ?? contextI18n.current,
  })

  // The controller fills the element and takes over what the server sent, so it is written only once.
  const html = untrack(() => EventCalendarController.html(options))

  onMount(() => {
    controller = new EventCalendarController(root!, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<!-- The reader can be in another time zone than the server. -->
<!-- svelte-ignore hydration_html_changed -->
<section aria-label={ariaLabel ?? label} {...rest} bind:this={root} class={['event-calendar', className]}>{@html html}</section>
