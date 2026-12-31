<script lang="ts">
  import { computeMeter } from '@umstack/core'
  import type { MeterProps } from './meter.js'
  import '@umstack/core/css/meter'

  let {
    value, min, max, low, high, optimum, label, valueLabel, showValueLabel = true,
    locale, formatOptions, color, size = 'md', radius = 'full', disableAnimation,
    class: className, ...rest
  }: MeterProps = $props()

  const view = $derived(computeMeter({
    value, min, max, low, high, optimum, label, valueLabel, showValueLabel,
    locale, formatOptions, color, size, radius, disableAnimation,
  }))
</script>

<div
  {...rest}
  class={['meter', className]}
  data-color={view.color}
  data-status={view.status}
  data-size={size}
  data-radius={radius}
  data-disable-animation={disableAnimation ? '' : undefined}
>
  <meter
    class="meter-native"
    min={view.min}
    max={view.max}
    low={view.low}
    high={view.high}
    optimum={view.optimum}
    value={view.value}
    aria-label={label}
    aria-valuetext={view.formattedValue}
  ></meter>
  {#if label || showValueLabel}
    <div class="meter-label-wrapper">
      {#if label}<span class="meter-label">{label}</span>{/if}
      {#if showValueLabel}<span class="meter-value">{view.formattedValue}</span>{/if}
    </div>
  {/if}
  <div class="meter-track" aria-hidden="true">
    <div class="meter-fill" style={`--meter-value: ${view.percent}%`}></div>
  </div>
</div>
