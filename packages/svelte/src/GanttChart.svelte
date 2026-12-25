<script lang="ts">
  import '@umstack/core/css/gantt-chart'
  import { onMount, untrack } from 'svelte'
  import { GanttChartController } from '@umstack/core'
  import type { GanttChartOptions } from '@umstack/core'
  import type { GanttChartProps } from './gantt-chart.js'

  let {
    tasks, links, scale, defaultScale, onScaleChange, today,
    locale, firstDayOfWeek, label, readOnly, onSelectTask, onTaskChange, labels,
    class: className, 'aria-label': ariaLabel, ...rest
  }: GanttChartProps = $props()

  let root: HTMLElement
  let controller: GanttChartController | undefined
  const options: GanttChartOptions = $derived({
    tasks, links, scale, defaultScale, onScaleChange, today,
    locale, firstDayOfWeek, label, readOnly, onSelectTask, onTaskChange, labels,
  })

  onMount(() => {
    controller = new GanttChartController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<section aria-label={ariaLabel ?? label} {...rest} bind:this={root} class={['gantt-chart', className]}></section>
