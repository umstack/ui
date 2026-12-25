<script lang="ts">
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

<section aria-label={ariaLabel ?? label} {...rest} bind:this={root} class={['resource-planner', className]}></section>
