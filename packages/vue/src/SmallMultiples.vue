<script setup lang="ts">
import { computed, useId } from 'vue'
import { smallMultiplesView } from '@umstack/core'
import type { SmallMultiplesOptions } from '@umstack/core'
import ChartFrame from './ChartFrame.vue'
import ChartMarks from './ChartMarks.vue'
import { useI18n } from './i18n.js'
import '@umstack/core/css/chart'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<SmallMultiplesOptions>(), { zeroBaseline: true })
const i18n = useI18n()
const id = useId()
const view = computed(() => smallMultiplesView({ ...props, locale: props.locale ?? i18n.value.locale, i18n: props.i18n ?? i18n.value }, id))
</script>
<template>
  <section
    v-bind="$attrs"
    class="chart-multiples"
    :aria-labelledby="view.titleId"
    :aria-describedby="view.description ? view.descriptionId : undefined"
  >
    <div class="chart-caption" :data-hidden="view.hideLabel ? '' : undefined">
      <span class="chart-title" :id="view.titleId">{{ view.label }}</span>
      <span v-if="view.description" class="chart-description" :id="view.descriptionId">{{ view.description }}</span>
    </div>
    <svg v-if="view.patterns.length" class="chart-defs" aria-hidden="true">
      <defs>
        <pattern
          v-for="pattern in view.patterns"
          :id="pattern.id"
          :key="pattern.id"
          :width="pattern.size"
          :height="pattern.size"
          patternUnits="userSpaceOnUse"
        >
          <path class="chart-texture" :d="pattern.d" />
        </pattern>
      </defs>
    </svg>
    <ul v-if="view.legend.length" class="chart-legend" role="list">
      <li v-for="item in view.legend" :key="item.key" class="chart-legend-item">
        <svg class="chart-key" viewBox="0 0 16 16" aria-hidden="true"><ChartMarks :marks="item.marks" /></svg>
        <span class="chart-legend-label">{{ item.label }}</span>
        {{ ' ' }}<span v-if="item.value !== undefined" class="chart-legend-value">{{ item.value }}</span>
      </li>
    </ul>
    <p v-if="view.empty" class="chart-multiples-empty">{{ view.empty }}</p>
    <div v-else class="chart-multiples-grid" :style="{ '--chart-panel-min': `${view.minPanelWidth}px` }">
      <ChartFrame v-for="panel in view.panels" :key="panel.key" :create="panel.create" />
    </div>
  </section>
</template>
