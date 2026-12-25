<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from 'vue'
import { ChartShapeController, chartToolbar, initialChartShapeState, isPointShown } from '@umstack/core'
import type { ChartExportFormat, ChartShapeState, ChartShapeView, ChartZoomViewport, LiveChartMemory } from '@umstack/core'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  create: (id: string, width?: number, zoom?: ChartZoomViewport, memory?: LiveChartMemory, paused?: boolean) => ChartShapeView
}>()

const emit = defineEmits<{
  'update:paused': [paused: boolean]
  pausedChange: [paused: boolean]
  export: [format: ChartExportFormat, filename: string]
}>()

const id = useId()
const root = ref<HTMLElement>()
const state = shallowRef<ChartShapeState>(initialChartShapeState)
let controller: ChartShapeController | undefined

// Reading a value moves through `state` on every pointer event; only these fields change the drawing.
const width = computed(() => state.value.width)
const zoom = computed(() => state.value.zoom)
const paused = computed(() => state.value.paused)
const view = computed<ChartShapeView>(previous => props.create(id, width.value, zoom.value, previous?.memory, paused.value))
const point = computed(() => view.value.point(state.value.index))
const active = computed(() => isPointShown(view.value, state.value))
const toolbar = computed(() => chartToolbar(view.value, state.value))

watch(view, () => controller?.sync(), { flush: 'post' })
onMounted(() => {
  controller = new ChartShapeController(root.value!, () => view.value, {
    onStateChange: next => { state.value = next },
    onPausedChange: next => {
      emit('update:paused', next)
      emit('pausedChange', next)
    },
    onExport: (format, filename) => emit('export', format, filename),
  })
})
onBeforeUnmount(() => {
  controller?.dispose()
  controller = undefined
})
</script>
<template>
  <figure
    v-bind="$attrs"
    ref="root"
    class="chart"
    :data-type="view.type"
    :data-zoomable="view.toolbar.zoomable ? '' : undefined"
    :aria-labelledby="view.titleId"
    :aria-describedby="view.description ? view.descriptionId : undefined"
  >
    <figcaption class="chart-caption" :data-hidden="view.hideLabel ? '' : undefined">
      <span class="chart-title" :id="view.titleId">{{ view.label }}</span>
      <span v-if="view.description" class="chart-description" :id="view.descriptionId">{{ view.description }}</span>
    </figcaption>
    <div v-if="toolbar" class="chart-toolbar" role="group" :aria-label="toolbar.name">
      <button
        v-for="item in toolbar.actions"
        :key="item.action"
        type="button"
        class="chart-action"
        :data-chart-action="item.action"
        :aria-label="item.label"
        :aria-disabled="item.disabled || undefined"
      >{{ item.text }}</button>
      <span v-for="text in toolbar.badges" :key="`badge-${text}`" class="chart-badge">{{ text }}</span>
    </div>
    <div class="chart-plot" dir="ltr">
      <meter
        v-if="view.meter"
        class="chart-meter-native"
        :min="view.meter.min"
        :max="view.meter.max"
        :value="view.meter.value"
        :aria-label="view.meter.label"
        :aria-valuetext="view.meter.valueText"
      >{{ view.meter.valueText }}</meter>
      <svg
        class="chart-image"
        :role="view.imageHidden ? undefined : 'img'"
        :aria-label="view.imageHidden ? undefined : view.imageLabel"
        :aria-hidden="view.imageHidden || undefined"
        :viewBox="view.viewBox"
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
        <path v-if="active && point.highlight" class="chart-highlight" :d="point.highlight" />
        <path
          v-for="line in view.grid"
          :key="line.key"
          class="chart-grid"
          :data-baseline="line.baseline ? '' : undefined"
          :d="line.d"
        />
        <path
          v-for="mark in view.marks"
          :key="mark.key"
          class="chart-mark"
          :data-kind="mark.kind"
          :data-color="mark.color"
          :data-level="mark.level"
          :d="mark.d"
          :fill="mark.fill"
        />
        <template v-if="active">
          <path
            v-for="mark in point.marks"
            :key="`p-${mark.key}`"
            class="chart-mark"
            :data-kind="mark.kind"
            :data-color="mark.color"
            :data-level="mark.level"
            :d="mark.d"
            :fill="mark.fill"
          />
        </template>
        <text
          v-for="label in view.axis"
          :key="label.key"
          class="chart-axis"
          :data-role="label.role"
          :x="label.x"
          :y="label.y"
          :text-anchor="label.anchor"
        >{{ label.text }}</text>
        <text
          v-for="label in view.shapeLabels"
          :key="label.key"
          class="chart-shape-label"
          :data-role="label.role"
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
      <input
        class="chart-cursor"
        type="range"
        form=""
        :min="0"
        :max="view.lastIndex"
        :step="1"
        :value="Math.min(state.index, view.lastIndex)"
        :tabindex="view.explorable && view.count > 0 ? undefined : -1"
        :aria-hidden="view.explorable ? undefined : true"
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
          <svg v-if="row.marks.length" class="chart-key" viewBox="0 0 16 16" aria-hidden="true">
            <path
              v-for="mark in row.marks"
              :key="mark.key"
              class="chart-mark"
              :data-kind="mark.kind"
              :data-color="mark.color"
              :data-level="mark.level"
              :d="mark.d"
              :fill="mark.fill"
            />
          </svg>
          <span class="chart-tooltip-value">{{ row.value }}</span>
          <span class="chart-tooltip-label">{{ row.label }}</span>
        </span>
      </div>
    </div>
    <ul v-if="view.legend.length" class="chart-legend" role="list">
      <li v-for="item in view.legend" :key="item.key" class="chart-legend-item">
        <svg class="chart-key" viewBox="0 0 16 16" aria-hidden="true">
          <path
            v-for="mark in item.marks"
            :key="mark.key"
            class="chart-mark"
            :data-kind="mark.kind"
            :data-color="mark.color"
            :data-level="mark.level"
            :d="mark.d"
            :fill="mark.fill"
          />
        </svg>
        <span class="chart-legend-label">{{ item.label }}</span>
        {{ ' ' }}<span v-if="item.value !== undefined" class="chart-legend-value">{{ item.value }}</span>
      </li>
    </ul>
    <details v-if="view.table" class="chart-data">
      <summary class="chart-data-toggle">{{ view.tableLabel }}</summary>
      <div class="chart-data-scroll" role="group" :aria-label="view.table.caption" tabindex="0">
        <table class="chart-table">
          <caption>{{ view.table.caption }}</caption>
          <thead>
            <tr><th v-for="(column, index) in view.table.columns" :key="index" scope="col">{{ column }}</th></tr>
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
    <p class="chart-live-status" role="status" :data-failed="state.failed ? '' : undefined">{{ state.announcement }}</p>
  </figure>
</template>
