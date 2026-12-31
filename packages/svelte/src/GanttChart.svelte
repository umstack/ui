<script lang="ts">
  import '@umstack/core/css/dropdown'
  import '@umstack/core/css/gantt-chart'
  import { GanttChartController } from '@umstack/core'
  import type { GanttChartOptions } from '@umstack/core'
  import type { GanttChartProps } from './gantt-chart.js'
  import { useView } from './use-view.svelte.js'
  import ViewContent from './ViewContent.svelte'

  let {
    tasks, links, scale, defaultScale, onScaleChange, today,
    locale, firstDayOfWeek, label, readOnly, onSelectTask, onTaskChange, labels, i18n,
    class: className, 'aria-label': ariaLabel, ...rest
  }: GanttChartProps = $props()

  let root: HTMLElement
  const options: GanttChartOptions = $derived({
    tasks, links, scale, defaultScale, onScaleChange, today,
    locale, firstDayOfWeek, label, readOnly, onSelectTask, onTaskChange, labels, i18n,
  })
  const view = useView(() => root, () => options, GanttChartController)
</script>

<section aria-label={ariaLabel ?? label} {...rest} {...view.attributes} bind:this={root} class={['gantt-chart', className]}><ViewContent nodes={view.children} /></section>
