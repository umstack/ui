<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from 'vue'
import { ChartShapeController, initialChartShapeState, isZoomed, zoomPercent } from '@umstack/core'
import type { ChartShapeState, ChartShapeView, ChartZoomViewport } from '@umstack/core'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  create: (id: string, width?: number, zoom?: ChartZoomViewport, previousDomain?: readonly [number, number]) => ChartShapeView
  paused?: boolean
}>()

const emit = defineEmits<{
  'update:paused': [paused: boolean]
  pausedChange: [paused: boolean]
  export: [format: 'svg' | 'png' | 'csv', filename: string]
}>()

const id = useId()
const root = ref<HTMLElement>()
const state = shallowRef<ChartShapeState>(initialChartShapeState)
let previousDomain: readonly [number, number] | undefined
let controller: ChartShapeController | undefined

const view = computed(() => {
  const next = props.create(id, state.value.width, state.value.zoom, previousDomain)
  if (next.domain) previousDomain = next.domain
  return next
})
const point = computed(() => view.value.point(state.value.index))
const active = computed(() => state.value.active && view.value.count > 0)
const zoomed = computed(() => isZoomed(state.value.zoom))
const effectivePaused = computed(() => props.paused ?? state.value.paused)
const showToolbar = computed(() => {
  const t = view.value.toolbar
  return t.zoomable || t.exportable || t.live
})

watch(() => props.paused, next => {
  if (next !== undefined) controller?.syncPaused(next)
})
watch(view, () => {
  controller?.syncZoomController()
})

onMounted(() => {
  controller = new ChartShapeController(root.value!, () => view.value, {
    onStateChange: next => { state.value = next },
    onPausedChange: paused => {
      emit('update:paused', paused)
      emit('pausedChange', paused)
    },
    onExport: (format, filename) => emit('export', format, filename),
  })
  if (props.paused !== undefined) controller.syncPaused(props.paused)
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
    :data-zoomable="view.toolbar.zoomable ? 'true' : undefined"
    :aria-labelledby="view.titleId"
    :aria-describedby="view.description ? view.descriptionId : undefined"
  >
    <figcaption class="chart-caption" :data-hidden="view.hideLabel ? '' : undefined">
      <span class="chart-title" :id="view.titleId">{{ view.label }}</span>
      <span v-if="view.description" class="chart-description" :id="view.descriptionId">{{ view.description }}</span>
    </figcaption>
    <div v-if="showToolbar" class="chart-toolbar" role="toolbar" :aria-label="view.label">
      <button
        v-if="view.toolbar.live"
        type="button"
        class="chart-action"
        data-chart-action="toggle-pause"
        :aria-pressed="effectivePaused ? 'true' : 'false'"
      >{{ effectivePaused ? view.toolbar.labels.resume : view.toolbar.labels.pause }}</button>
      <template v-if="view.toolbar.zoomable">
        <button type="button" class="chart-action" data-chart-action="zoom-in" :aria-label="view.toolbar.labels.zoomIn">+</button>
        <button type="button" class="chart-action" data-chart-action="zoom-out" :aria-label="view.toolbar.labels.zoomOut" :disabled="!zoomed">−</button>
        <button type="button" class="chart-action" data-chart-action="zoom-reset" :disabled="!zoomed">{{ view.toolbar.labels.zoomReset }}</button>
        <span v-if="zoomed" class="chart-zoom-badge" aria-hidden="true">{{ zoomPercent(state.zoom) }}%</span>
      </template>
      <template v-if="view.toolbar.exportable">
        <button type="button" class="chart-action" data-chart-action="export-svg">{{ view.toolbar.labels.exportSvg }}</button>
        <button type="button" class="chart-action" data-chart-action="export-png">{{ view.toolbar.labels.exportPng }}</button>
        <button v-if="view.table" type="button" class="chart-action" data-chart-action="export-csv">{{ view.toolbar.labels.exportCsv }}</button>
      </template>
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
        role="img"
        :aria-label="view.imageLabel"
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
    <p class="chart-live-status" role="status" aria-live="polite">{{ state.announcement }}</p>
  </figure>
</template>
