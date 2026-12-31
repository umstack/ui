<script lang="ts">
  import '@umstack/core/css/dropdown'
  import '@umstack/core/css/timetable'
  import { TimetableController } from '@umstack/core'
  import type { TimetableOptions } from '@umstack/core'
  import type { TimetableProps } from './timetable.js'
  import { useView } from './use-view.svelte.js'
  import ViewContent from './ViewContent.svelte'

  let {
    days, periods, entries, room, defaultRoom, onRoomChange, hideRoomFilter,
    week, defaultWeek, onWeekChange, hideWeekFilter, layout, today, headingLevel,
    label, readOnly, onSelectEntry, onEntryMove, labels, i18n,
    class: className, 'aria-label': ariaLabel, ...rest
  }: TimetableProps = $props()

  let root: HTMLElement
  const options: TimetableOptions = $derived({
    days, periods, entries, room, defaultRoom, onRoomChange, hideRoomFilter,
    week, defaultWeek, onWeekChange, hideWeekFilter, layout, today, headingLevel,
    label, readOnly, onSelectEntry, onEntryMove, labels, i18n,
  })
  const view = useView(() => root, () => options, TimetableController)
</script>

<section aria-label={ariaLabel ?? label} {...rest} {...view.attributes} bind:this={root} class={['timetable', className]}><ViewContent nodes={view.children} /></section>
