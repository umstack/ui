<script lang="ts">
  import { calendarHeatmapView } from '@umstack/core'
  import ChartFrame from './ChartFrame.svelte'
  import type { CalendarHeatmapProps } from './chart.js'

  let {
    label, description, hideLabel, locale, formatValue, labels,
    items, year, start, end, firstDayOfWeek, color, min, max, rowHeight,
    ...rest
  }: CalendarHeatmapProps = $props()
  const create = (id: string, width?: number) => calendarHeatmapView({
    label, description, hideLabel, locale, formatValue, labels,
    items, year, start, end, firstDayOfWeek, color, min, max, rowHeight,
  }, id, width)
</script>

<ChartFrame {...rest} {create} />
