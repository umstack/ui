<script lang="ts">
  import '@umstack/core/css/dropdown'
  import '@umstack/core/css/event-calendar'
  import { EventCalendarController } from '@umstack/core'
  import type { EventCalendarOptions } from '@umstack/core'
  import type { EventCalendarProps } from './event-calendar.js'
  import { useView } from './use-view.svelte.js'
  import ViewContent from './ViewContent.svelte'

  let {
    events, view, defaultView, onViewChange, date, defaultDate, onDateChange, today,
    locale, timeZone, firstDayOfWeek, showWeekNumbers, startHour, endHour, stepMinutes,
    label, readOnly, onSelectEvent, onEventMove, labels, i18n,
    class: className, 'aria-label': ariaLabel, ...rest
  }: EventCalendarProps = $props()

  let root: HTMLElement
  const options: EventCalendarOptions = $derived({
    events, view, defaultView, onViewChange, date, defaultDate, onDateChange, today,
    locale, timeZone, firstDayOfWeek, showWeekNumbers, startHour, endHour, stepMinutes,
    label, readOnly, onSelectEvent, onEventMove, labels, i18n,
  })
  const content = useView(() => root, () => options, EventCalendarController)
</script>

<section aria-label={ariaLabel ?? label} {...rest} {...content.attributes} bind:this={root} class={['event-calendar', className]}><ViewContent nodes={content.children} /></section>
