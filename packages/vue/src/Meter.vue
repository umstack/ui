<script setup lang="ts">
import { computed } from 'vue'
import { computeMeter } from '@umstack/core'
import type { MeterProps } from './small-display-types.js'
import '@umstack/core/css/meter'

const props = withDefaults(defineProps<MeterProps>(), {
  showValueLabel: true,
  size: 'md',
  radius: 'full',
})

const view = computed(() => computeMeter(props))
</script>

<template>
  <div
    class="meter"
    :data-color="view.color"
    :data-status="view.status"
    :data-size="size"
    :data-radius="radius"
    :data-disable-animation="disableAnimation ? '' : undefined"
  >
    <meter
      class="meter-native"
      :min="view.min"
      :max="view.max"
      :low="view.low"
      :high="view.high"
      :optimum="view.optimum"
      :value="view.value"
      :aria-label="label"
      :aria-valuetext="view.formattedValue"
    />
    <div v-if="label || showValueLabel" class="meter-label-wrapper">
      <span v-if="label" class="meter-label">{{ label }}</span>
      <span v-if="showValueLabel" class="meter-value">{{ view.formattedValue }}</span>
    </div>
    <div class="meter-track" aria-hidden="true">
      <div class="meter-fill" :style="{ '--meter-value': `${view.percent}%` }" />
    </div>
  </div>
</template>
