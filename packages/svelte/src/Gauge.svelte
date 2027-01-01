<script lang="ts">
  import { gaugeView } from '@umstack/core'
  import ChartShapeFrame from './ChartShapeFrame.svelte'
  import type { GaugeProps } from './gauge.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/gauge'

  let {
    label, description, hideLabel, locale, formatValue, labels, i18n: propsI18n,
    exportable, exportFilename, onExport,
    value, min, max, unit, target, targetLabel, zones, color, size, startAngle, endAngle,
    ...rest
  }: GaugeProps = $props()
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  const create = (id: string) => gaugeView({
    label, description, hideLabel, locale, formatValue, labels, i18n,
    exportable, exportFilename,
    value, min, max, unit, target, targetLabel, zones, color, size, startAngle, endAngle,
  }, id)
</script>

<ChartShapeFrame {...rest} {create} {onExport} />
