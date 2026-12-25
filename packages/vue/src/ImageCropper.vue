<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectImageCropper, ImageCropperState, syncImageCropper } from '@umstack/core'
import type { ImageCropperProps } from './media-fields-types.js'
import '@umstack/core/css/image-cropper'

const props = withDefaults(defineProps<ImageCropperProps>(), { variant: 'flat' })
const emit = defineEmits<{
  'update:value': [value: string]
  valueChange: [value: string]
}>()

const id = `${useId()}-image-cropper`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const state = new ImageCropperState(id, { ...props })

const view = computed(() => {
  version.value
  state.sync({ ...props })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncImageCropper(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectImageCropper(rootRef.value!, state, {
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
    class="image-cropper"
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
    <label v-if="label" :id="`${id}-label`" :for="`${id}-file`" class="image-cropper-label">{{ label }}</label>
    <div class="image-cropper-stage" :aria-label="view.labels.stageLabel">
      <img
        class="image-cropper-image"
        :src="view.hasImage ? view.src : undefined"
        alt=""
        draggable="false"
        :hidden="!view.hasImage"
        :style="{ transform: view.imageTransform }"
      />
      <div
        class="image-cropper-frame"
        role="application"
        :tabindex="view.canEdit ? 0 : -1"
        :aria-label="view.labels.cropFrameLabel"
        :hidden="!view.hasImage"
        :style="view.frameStyle"
      />
      <p class="image-cropper-empty" :hidden="view.hasImage">{{ view.labels.empty }}</p>
    </div>
    <div class="image-cropper-controls">
      <button type="button" class="image-cropper-button" data-action="choose" :disabled="view.locked">
        {{ view.hasImage ? view.labels.replaceImage : view.labels.chooseImage }}
      </button>
      <button type="button" class="image-cropper-button" data-action="rotate-left" :disabled="view.locked" :aria-disabled="view.canEdit ? undefined : 'true'">
        {{ view.labels.rotateLeft }}
      </button>
      <button type="button" class="image-cropper-button" data-action="rotate-right" :disabled="view.locked" :aria-disabled="view.canEdit ? undefined : 'true'">
        {{ view.labels.rotateRight }}
      </button>
      <button type="button" class="image-cropper-button" data-action="flip" :disabled="view.locked" :aria-disabled="view.canEdit ? undefined : 'true'" :aria-pressed="view.flipX ? 'true' : 'false'">
        {{ view.labels.flipHorizontal }}
      </button>
      <button type="button" class="image-cropper-button" data-action="reset" :disabled="view.locked" :aria-disabled="view.canEdit ? undefined : 'true'">
        {{ view.labels.resetCrop }}
      </button>
      <button type="button" class="image-cropper-button" data-action="remove" :disabled="view.locked" :aria-disabled="view.canEdit ? undefined : 'true'">
        {{ view.labels.removeImage }}
      </button>
      <label class="image-cropper-zoom-field" :for="`${id}-zoom`">
        <span class="image-cropper-zoom-label">{{ view.labels.zoom }} {{ view.zoomPercent }}%</span>
        <input
          :id="`${id}-zoom`"
          type="range"
          class="image-cropper-zoom"
          :min="view.minZoom"
          :max="view.maxZoom"
          step="0.05"
          :value="view.zoom"
          :disabled="!view.canEdit"
          :aria-label="view.labels.zoom"
        />
      </label>
    </div>
    <input
      :id="`${id}-file`"
      type="file"
      class="image-cropper-file"
      :accept="view.accept"
      :disabled="disabled"
      :required="view.behavior === 'native' && view.inputRequired"
      :aria-required="view.behavior === 'aria' && view.inputRequired ? 'true' : undefined"
      :aria-describedby="view.describedBy"
      :aria-invalid="view.error ? 'true' : undefined"
    />
    <input type="hidden" class="image-cropper-value" :name="name" :value="view.value" :disabled="disabled" />
    <p v-if="description" :id="`${id}-description`" class="image-cropper-description">{{ description }}</p>
    <p :id="`${id}-error`" class="image-cropper-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    <p class="image-cropper-status" role="status">{{ view.status }}</p>
  </div>
</template>
