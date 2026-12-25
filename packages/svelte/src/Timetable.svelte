<script lang="ts">
  import '@umstack/core/css/timetable'
  import { onMount, untrack } from 'svelte'
  import { TimetableController } from '@umstack/core'
  import type { TimetableOptions } from '@umstack/core'
  import type { TimetableProps } from './timetable.js'

  let {
    days, periods, entries, room, defaultRoom, onRoomChange, hideRoomFilter,
    label, readOnly, onSelectEntry, onEntryMove, labels,
    class: className, 'aria-label': ariaLabel, ...rest
  }: TimetableProps = $props()

  let root: HTMLElement
  let controller: TimetableController | undefined
  const options: TimetableOptions = $derived({
    days, periods, entries, room, defaultRoom, onRoomChange, hideRoomFilter,
    label, readOnly, onSelectEntry, onEntryMove, labels,
  })

  onMount(() => {
    controller = new TimetableController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<section aria-label={ariaLabel ?? label} {...rest} bind:this={root} class={['timetable', className]}></section>
