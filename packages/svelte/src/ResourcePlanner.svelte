<script lang="ts">
  import '@umstack/core/css/dropdown'
  import '@umstack/core/css/resource-planner'
  import { onMount, untrack } from 'svelte'
  import { ResourcePlannerController } from '@umstack/core'
  import type { ResourcePlannerOptions } from '@umstack/core'
  import type { ResourcePlannerProps } from './resource-planner.js'

  let {
    resources, allocations, view, defaultView, onViewChange, date, defaultDate, onDateChange,
    group, defaultGroup, onGroupChange, today, locale, timeZone, firstDayOfWeek,
    startHour, endHour, stepMinutes, label, readOnly, onSelectAllocation, onAllocationMove, labels,
    class: className, 'aria-label': ariaLabel, ...rest
  }: ResourcePlannerProps = $props()

  let root: HTMLElement
  let controller: ResourcePlannerController | undefined
  const options: ResourcePlannerOptions = $derived({
    resources, allocations, view, defaultView, onViewChange, date, defaultDate, onDateChange,
    group, defaultGroup, onGroupChange, today, locale, timeZone, firstDayOfWeek,
    startHour, endHour, stepMinutes, label, readOnly, onSelectAllocation, onAllocationMove, labels,
  })

  // The controller fills the element and takes over what the server sent, so it is written only once.
  const html = untrack(() => ResourcePlannerController.html(options))

  onMount(() => {
    controller = new ResourcePlannerController(root, () => options)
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
<section aria-label={ariaLabel ?? label} {...rest} bind:this={root} class={['resource-planner', className]}>{@html html}</section>
