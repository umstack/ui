<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useId } from 'vue'
import { ChartController, initialChartState } from '@umstack/core'
import type { ChartState, ChartView } from '@umstack/core'
import ChartMarks from './ChartMarks.vue'
import '@umstack/core/css/chart'

// Applied first in the template, so a consumer cannot replace the chart's own name.
defineOptions({ inheritAttrs: false })
const props = defineProps<{ create: (id: string, width?: number) => ChartView }>()
const id = useId()
const root = ref<HTMLElement>()
const state = shallowRef<ChartState>(initialChartState)
const width = computed(() => state.value.width)
const view = computed(() => props.create(id, width.value))
const point = computed(() => view.value.point(state.value.index))
const active = computed(() => state.value.active && view.value.count > 0)
let controller: ChartController | undefined
onMounted(() => {
  controller = new ChartController(root.value!, () => view.value, next => { state.value = next })
})
onBeforeUnmount(() => controller?.dispose())
</script>
<template>
  <figure
    v-bind="$attrs"
    ref="root"
    class="chart"
    :data-type="view.type"
    :aria-labelledby="view.titleId"
    :aria-describedby="view.description ? view.descriptionId : undefined"
  >
    <figcaption class="chart-caption" :data-hidden="view.hideLabel ? '' : undefined">
      <span class="chart-title" :id="view.titleId">{{ view.label }}</span>
      <span v-if="view.description" class="chart-description" :id="view.descriptionId">{{ view.description }}</span>
    </figcaption>
    <div class="chart-plot" dir="ltr">
      <svg
        class="chart-image"
        role="img"
        :aria-label="view.imageLabel"
        :viewBox="`0 0 ${view.width} ${view.height}`"
        :width="view.width"
        :height="view.height"
      >
        <defs v-if="view.patterns.length">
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
        <path v-if="active" class="chart-highlight" :d="point.highlight" />
        <path
          v-for="line in view.grid"
          :key="line.key"
          class="chart-grid"
          :data-baseline="line.baseline ? '' : undefined"
          :d="line.d"
        />
        <ChartMarks :marks="view.marks" />
        <ChartMarks v-if="active" :marks="point.marks" />
        <text
          v-for="label in view.axis"
          :key="label.key"
          class="chart-axis"
          :x="label.x"
          :y="label.y"
          :text-anchor="label.anchor"
        >{{ label.text }}</text>
      </svg>
      <p v-if="view.empty" class="chart-empty">{{ view.empty }}</p>
      <div v-if="view.center && !active" class="chart-center" aria-hidden="true">
        <span class="chart-center-value">{{ view.center.value }}</span>
        <span class="chart-center-label">{{ view.center.label }}</span>
      </div>
      <!-- An empty form owner keeps the control out of submission, reset, and validation. -->
      <input
        class="chart-cursor"
        type="range"
        form=""
        :min="0"
        :max="view.lastIndex"
        :step="1"
        :value="Math.min(state.index, view.lastIndex)"
        :tabindex="view.count > 0 ? undefined : -1"
        :aria-label="view.exploreLabel"
        :aria-valuetext="point.valueText"
      />
      <div
        v-if="active"
        class="chart-tooltip"
        :data-side="point.side"
        :style="{ left: point.left, top: point.top }"
        aria-hidden="true"
      >
        <span class="chart-tooltip-title">{{ point.title }}</span>
        <span v-for="row in point.rows" :key="row.key" class="chart-tooltip-row">
          <svg class="chart-key" viewBox="0 0 16 16" aria-hidden="true"><ChartMarks :marks="row.marks" /></svg>
          <span class="chart-tooltip-value">{{ row.value }}</span>
          <span class="chart-tooltip-label">{{ row.label }}</span>
        </span>
      </div>
    </div>
    <ul v-if="view.legend.length" class="chart-legend" role="list">
      <li v-for="item in view.legend" :key="item.key" class="chart-legend-item">
        <svg class="chart-key" viewBox="0 0 16 16" aria-hidden="true"><ChartMarks :marks="item.marks" /></svg>
        <span class="chart-legend-label">{{ item.label }}</span>
        {{ ' ' }}<span v-if="item.value !== undefined" class="chart-legend-value">{{ item.value }}</span>
      </li>
    </ul>
    <!-- Moving between points changes nothing here, so a long table is skipped. -->
    <details v-if="view.table" v-memo="[view]" class="chart-data">
      <summary class="chart-data-toggle">{{ view.tableLabel }}</summary>
      <div class="chart-data-scroll" role="group" :aria-label="view.table.caption" tabindex="0">
        <table class="chart-table">
          <caption>{{ view.table.caption }}</caption>
          <thead>
            <tr>
              <th v-for="(column, index) in view.table.columns" :key="index" scope="col">{{ column }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in view.table.rows" :key="row.key">
              <th scope="row">{{ row.header }}</th>
              <td v-for="(cell, index) in row.cells" :key="index">{{ cell }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>
  </figure>
</template>
