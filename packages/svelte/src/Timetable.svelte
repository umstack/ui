<script lang="ts">
  import '@umstack/core/css/dropdown'
  import '@umstack/core/css/timetable'
  import { onMount, untrack } from 'svelte'
  import { TimetableController } from '@umstack/core'
  import type { TimetableOptions } from '@umstack/core'
  import type { TimetableProps } from './timetable.js'
  import { useI18n } from './i18n.svelte.js'

  let {
    days, periods, entries, room, defaultRoom, onRoomChange, hideRoomFilter,
    week, defaultWeek, onWeekChange, hideWeekFilter, layout, today, headingLevel,
    label, readOnly, onSelectEntry, onEntryMove, labels, i18n,
    class: className, 'aria-label': ariaLabel, ...rest
  }: TimetableProps = $props()

  let root: HTMLElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  let controller: TimetableController | undefined
  const options: TimetableOptions = $derived({
    days, periods, entries, room, defaultRoom, onRoomChange, hideRoomFilter,
    week, defaultWeek, onWeekChange, hideWeekFilter, layout, today, headingLevel,
    label, readOnly, onSelectEntry, onEntryMove, labels, i18n: i18n ?? contextI18n.current,
  })

  // The controller fills the element and takes over what the server sent, so it is written only once.
  const html = untrack(() => TimetableController.html(options))

  onMount(() => {
    controller = new TimetableController(root!, () => options)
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
<section aria-label={ariaLabel ?? label} {...rest} bind:this={root} class={['timetable', className]}>{@html html}</section>
