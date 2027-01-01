<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectImageCropper, ImageCropperState, syncImageCropper } from '@umstack/core'
import type { ImageCropValue } from '@umstack/core'
import type { ImageCropperProps } from './media-fields-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/image-cropper'

const props = withDefaults(defineProps<ImageCropperProps>(), { variant: 'flat' })
const emit = defineEmits<{
  'update:value': [value: ImageCropValue | null]
  valueChange: [value: ImageCropValue | null]
}>()

const id = `${useId()}-image-cropper`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new ImageCropperState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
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
    <div class="image-cropper-stage" role="group" :aria-label="view.labels.stageLabel">
      <div class="image-cropper-canvas" dir="ltr" :hidden="!view.hasImage">
        <img class="image-cropper-image" :crossorigin="view.crossOrigin" :src="view.src || undefined" alt="" draggable="false" />
        <div
          class="image-cropper-frame"
          role="application"
          :tabindex="view.canEdit ? 0 : -1"
          :aria-label="view.labels.cropFrameLabel"
          :hidden="!view.ready"
        >
          <span class="image-cropper-handle" aria-hidden="true" />
        </div>
      </div>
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
      <button type="button" class="image-cropper-button" data-action="remove" :disabled="view.locked" :aria-disabled="view.canRemove ? undefined : 'true'">
        {{ view.labels.removeImage }}
      </button>
      <label class="image-cropper-size-field" :for="`${id}-width`">
        <span>{{ view.fixedShape ? view.labels.size : view.labels.width }}</span>
        <input
          :id="`${id}-width`"
          type="range"
          class="image-cropper-size"
          data-side="width"
          min="5"
          :max="view.maxWidthPercent"
          :value="view.widthPercent"
          :aria-valuetext="`${view.widthPercent}%`"
          :disabled="!view.canEdit"
        />
      </label>
      <label class="image-cropper-size-field" :for="`${id}-height`" :hidden="view.fixedShape">
        <span>{{ view.labels.height }}</span>
        <input
          :id="`${id}-height`"
          type="range"
          class="image-cropper-size"
          data-side="height"
          min="5"
          max="100"
          :value="view.heightPercent"
          :aria-valuetext="`${view.heightPercent}%`"
          :disabled="!view.canEdit"
        />
      </label>
      <span class="image-cropper-result" :hidden="!view.resultText">{{ view.resultText }}</span>
    </div>
    <input
      :id="`${id}-file`"
      type="file"
      class="image-cropper-file"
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
    <p v-if="description" :id="`${id}-description`" class="image-cropper-description">{{ description }}</p>
    <p :id="`${id}-error`" class="image-cropper-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    <p class="image-cropper-status" role="status">{{ view.status }}</p>
  </div>
</template>
