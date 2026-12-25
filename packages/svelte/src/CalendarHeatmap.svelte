<script lang="ts">
  import { calendarHeatmapView } from '@umstack/core'
  import ChartFrame from './ChartFrame.svelte'
  import type { CalendarHeatmapProps } from './chart.js'
  import { useI18n } from './i18n.svelte.js'

  let {
    label, description, hideLabel, locale, formatValue, labels, i18n: propsI18n,
    items, year, start, end, firstDayOfWeek, color, min, max, rowHeight,
    ...rest
  }: CalendarHeatmapProps = $props()
  const contextI18n = useI18n()
  const resolvedI18n = $derived(propsI18n ?? contextI18n.current)
  const create = (id: string, width?: number) => calendarHeatmapView({
    label, description, hideLabel, locale: locale ?? resolvedI18n.locale, i18n: resolvedI18n, formatValue, labels,
    items, year, start, end, firstDayOfWeek, color, min, max, rowHeight,
  }, id, width)
</script>

<ChartFrame {...rest} {create} />
