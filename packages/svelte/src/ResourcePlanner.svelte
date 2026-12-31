<script lang="ts">
  import '@umstack/core/css/dropdown'
  import '@umstack/core/css/resource-planner'
  import { ResourcePlannerController } from '@umstack/core'
  import type { ResourcePlannerOptions } from '@umstack/core'
  import type { ResourcePlannerProps } from './resource-planner.js'
  import { useView } from './use-view.svelte.js'
  import ViewContent from './ViewContent.svelte'

  let {
    resources, allocations, view, defaultView, onViewChange, date, defaultDate, onDateChange,
    group, defaultGroup, onGroupChange, today, locale, timeZone, firstDayOfWeek,
    startHour, endHour, stepMinutes, label, readOnly, onSelectAllocation, onAllocationMove, labels, i18n,
    class: className, 'aria-label': ariaLabel, ...rest
  }: ResourcePlannerProps = $props()

  let root: HTMLElement
  const options: ResourcePlannerOptions = $derived({
    resources, allocations, view, defaultView, onViewChange, date, defaultDate, onDateChange,
    group, defaultGroup, onGroupChange, today, locale, timeZone, firstDayOfWeek,
    startHour, endHour, stepMinutes, label, readOnly, onSelectAllocation, onAllocationMove, labels, i18n,
  })
  const content = useView(() => root, () => options, ResourcePlannerController)
</script>

<section aria-label={ariaLabel ?? label} {...rest} {...content.attributes} bind:this={root} class={['resource-planner', className]}><ViewContent nodes={content.children} /></section>
