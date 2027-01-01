<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import {
  arrowHeadPoints,
  connectImageAnnotator,
  ImageAnnotatorState,
  syncImageAnnotator,
} from '@umstack/core'
import type { ImageAnnotationDocument } from '@umstack/core'
import type { ImageAnnotatorProps } from './media-fields-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/image-annotator'

const props = withDefaults(defineProps<ImageAnnotatorProps>(), { variant: 'flat' })
const emit = defineEmits<{
  'update:value': [value: ImageAnnotationDocument | null]
  valueChange: [value: ImageAnnotationDocument | null]
}>()

const id = `${useId()}-image-annotator`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new ImageAnnotatorState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

const tools = ['pen', 'arrow', 'rect', 'text'] as const

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncImageAnnotator(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectImageAnnotator(rootRef.value!, state, {
    onValueChange: value => {
      emit('update:value', value)
      emit('valueChange', value)
    },
    render: () => { version.value++ },
  })
})
onUpdated(applyView)
onUnmounted(() => disconnect())
</script>

<template>
  <div
    ref="rootRef"
    class="image-annotator"
    role="group"
    :aria-label="view.groupLabel"
    :aria-labelledby="view.groupLabelledby"
    :data-variant="variant"
    :data-radius="radius"
    :data-disabled="disabled ? 'true' : undefined"
    :data-readonly="readOnly ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <label v-if="label" :id="`${id}-label`" :for="`${id}-file`" class="image-annotator-label">{{ label }}</label>
    <div class="image-annotator-toolbar">
      <div class="image-annotator-tools">
        <button type="button" class="image-annotator-button" data-action="choose" :disabled="view.locked">
          {{ view.labels.chooseImage }}
        </button>
        <button
          v-for="tool in tools"
          :key="tool"
          type="button"
          class="image-annotator-button"
          data-action="tool"
          :data-tool="tool"
          :disabled="view.locked"
          :aria-pressed="view.tool === tool ? 'true' : 'false'"
        >
          {{ tool === 'pen' ? view.labels.toolPen : tool === 'arrow' ? view.labels.toolArrow : tool === 'rect' ? view.labels.toolRect : view.labels.toolText }}
        </button>
        <button type="button" class="image-annotator-button" data-action="add-shape" :hidden="!view.canAddShape">
          {{ view.labels.addShape }}
        </button>
      </div>
      <div class="image-annotator-colors" role="group" :aria-label="view.labels.colorGroup">
        <button
          v-for="swatch in view.colors"
          :key="swatch.value"
          type="button"
          class="image-annotator-color"
          :data-color="swatch.value"
          :aria-label="swatch.label"
          :aria-pressed="view.color === swatch.value ? 'true' : 'false'"
          :disabled="view.locked"
        />
      </div>
      <div class="image-annotator-history">
        <button type="button" class="image-annotator-button" data-action="undo" :disabled="view.locked" :aria-disabled="view.canUndo ? undefined : 'true'">
          {{ view.labels.undo }}
        </button>
        <button type="button" class="image-annotator-button" data-action="redo" :disabled="view.locked" :aria-disabled="view.canRedo ? undefined : 'true'">
          {{ view.labels.redo }}
        </button>
        <button type="button" class="image-annotator-button" data-action="clear" :disabled="view.locked" :aria-disabled="view.canClear ? undefined : 'true'">
          {{ view.labels.clear }}
        </button>
      </div>
    </div>
    <div class="image-annotator-stage">
      <img
        class="image-annotator-picture"
        :crossorigin="view.crossOrigin"
        :src="view.src || undefined"
        :alt="view.alt"
        draggable="false"
        :hidden="!view.hasImage"
      />
      <svg class="image-annotator-svg" :viewBox="view.viewBox" role="img" :aria-label="view.drawingLabel">
        <g class="image-annotator-items">
          <template v-for="item in view.items" :key="item.id">
            <path v-if="item.kind === 'path'" :d="item.path" fill="none" :stroke="item.color" :stroke-width="item.strokeWidth" stroke-linecap="round" stroke-linejoin="round" />
            <g v-else-if="item.kind === 'arrow'">
              <line :x1="item.x1" :y1="item.y1" :x2="item.x2" :y2="item.y2" :stroke="item.color" :stroke-width="item.strokeWidth" stroke-linecap="round" />
              <polygon :points="arrowHeadPoints(item.x1, item.y1, item.x2, item.y2)" :fill="item.color" />
            </g>
            <rect v-else-if="item.kind === 'rect'" :x="item.x" :y="item.y" :width="item.width" :height="item.height" fill="none" :stroke="item.color" :stroke-width="item.strokeWidth" />
            <text v-else :fill="item.color" :font-size="item.fontSize" font-weight="600">
              <tspan v-for="(line, index) in item.lines" :key="index" :x="line.x" :y="line.y">{{ line.text }}</tspan>
            </text>
          </template>
        </g>
        <path class="image-annotator-live" fill="none" :stroke="view.color" :stroke-width="view.strokeWidth" stroke-linecap="round" stroke-linejoin="round" :d="view.livePath" />
        <g class="image-annotator-live-group">
          <line v-if="view.liveShape?.kind === 'arrow'" :x1="view.liveShape.x1" :y1="view.liveShape.y1" :x2="view.liveShape.x2" :y2="view.liveShape.y2" :stroke="view.color" :stroke-width="view.strokeWidth" stroke-dasharray="6 4" />
          <rect v-else-if="view.liveShape?.kind === 'rect'" :x="view.liveShape.x" :y="view.liveShape.y" :width="view.liveShape.width" :height="view.liveShape.height" fill="none" :stroke="view.color" :stroke-width="view.strokeWidth" stroke-dasharray="6 4" />
        </g>
      </svg>
      <p class="image-annotator-empty" :hidden="view.hasImage">{{ view.labels.emptyImage }}</p>
    </div>
    <label :for="`${id}-note`" class="image-annotator-note-label">{{ view.labels.noteLabel }}</label>
    <div class="image-annotator-note-row">
      <input
        :id="`${id}-note`"
        type="text"
        class="image-annotator-note-input"
        maxlength="140"
        :placeholder="view.labels.notePlaceholder"
        :value="view.noteText"
        :disabled="disabled"
        :readonly="readOnly"
      />
      <button type="button" class="image-annotator-button" data-action="add-note" :disabled="view.locked" :aria-disabled="view.canDraw ? undefined : 'true'">
        {{ view.labels.addNote }}
      </button>
    </div>
    <ul class="image-annotator-list" :hidden="view.items.length === 0">
      <li v-for="item in view.items" :key="item.id" class="image-annotator-list-item">
        <button type="button" class="image-annotator-item" :data-item-id="item.id" :aria-label="view.labels.moveItem(item.label)" :disabled="view.locked">{{ item.label }}</button>
        <button type="button" class="image-annotator-remove-item" :data-item-id="item.id" :aria-label="view.labels.removeItem(item.label)" :disabled="view.locked">×</button>
      </li>
    </ul>
    <input
      :id="`${id}-file`"
      type="file"
      class="image-annotator-file"
      :data-name="name"
      :accept="view.accept"
      :aria-label="view.groupLabel"
      :aria-labelledby="view.groupLabelledby"
      :disabled="disabled"
      :required="view.behavior === 'native' && view.inputRequired"
      :aria-required="view.behavior === 'aria' && view.inputRequired ? 'true' : undefined"
      :aria-describedby="view.describedBy"
      :aria-invalid="view.error ? 'true' : undefined"
    />
    <p v-if="description" :id="`${id}-description`" class="image-annotator-description">{{ description }}</p>
    <p :id="`${id}-error`" class="image-annotator-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    <p class="image-annotator-status" role="status">{{ view.status }}</p>
  </div>
</template>
