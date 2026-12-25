<script lang="ts">
  import '@umstack/core/css/dropdown'
  import '@umstack/core/css/gantt-chart'
  import { onMount, untrack } from 'svelte'
  import { GanttChartController } from '@umstack/core'
  import type { GanttChartOptions } from '@umstack/core'
  import type { GanttChartProps } from './gantt-chart.js'
  import { useI18n } from './i18n.svelte.js'

  let {
    tasks, links, scale, defaultScale, onScaleChange, today,
    locale, firstDayOfWeek, label, readOnly, onSelectTask, onTaskChange, labels, i18n,
    class: className, 'aria-label': ariaLabel, ...rest
  }: GanttChartProps = $props()

  let root: HTMLElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  let controller: GanttChartController | undefined
  const options: GanttChartOptions = $derived({
    tasks, links, scale, defaultScale, onScaleChange, today,
    locale, firstDayOfWeek, label, readOnly, onSelectTask, onTaskChange, labels, i18n: i18n ?? contextI18n.current,
  })

  // The controller fills the element and takes over what the server sent, so it is written only once.
  const html = untrack(() => GanttChartController.html(options))

  onMount(() => {
    controller = new GanttChartController(root!, () => options)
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
<section aria-label={ariaLabel ?? label} {...rest} bind:this={root} class={['gantt-chart', className]}>{@html html}</section>
