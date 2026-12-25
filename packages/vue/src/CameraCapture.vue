<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { CameraCaptureState, connectCameraCapture, syncCameraCapture } from '@umstack/core'
import type { CameraCaptureProps } from './media-fields-types.js'
import '@umstack/core/css/camera-capture'

const props = withDefaults(defineProps<CameraCaptureProps>(), { variant: 'flat' })
const emit = defineEmits<{
  'update:value': [value: string]
  valueChange: [value: string]
}>()

const id = `${useId()}-camera-capture`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const state = new CameraCaptureState(id, { ...props })

const view = computed(() => {
  version.value
  state.sync({ ...props })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncCameraCapture(rootRef.value, view.value, state.stream) }

onMounted(() => {
  applyView()
  disconnect = connectCameraCapture(rootRef.value!, state, {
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
    class="camera-capture"
    role="group"
    :aria-label="view.groupLabel"
    :aria-labelledby="view.groupLabelledby"
    :data-variant="variant"
    :data-radius="radius"
    :data-phase="view.phase"
    :data-disabled="disabled ? 'true' : undefined"
    :data-readonly="readOnly ? 'true' : undefined"
    :data-required="required ? 'true' : undefined"
    :data-invalid="view.error ? 'true' : undefined"
  >
    <label v-if="label" :id="`${id}-label`" :for="`${id}-file`" class="camera-capture-label">{{ label }}</label>
    <div class="camera-capture-stage">
      <video
        class="camera-capture-video"
        playsinline
        muted
        autoplay
        :aria-label="view.labels.livePreviewLabel"
        :hidden="!view.cameraActive"
      />
      <img
        class="camera-capture-preview"
        :src="view.hasPhoto ? view.value : undefined"
        :alt="view.labels.previewAlt"
        :hidden="view.cameraActive || !view.hasPhoto"
      />
      <p class="camera-capture-empty" :hidden="view.cameraActive || view.hasPhoto">{{ view.labels.empty }}</p>
    </div>
    <div class="camera-capture-actions">
      <button type="button" class="camera-capture-button" data-action="open" :hidden="view.cameraActive || view.hasPhoto" :disabled="view.locked || view.cameraBusy">
        {{ view.labels.openCamera }}
      </button>
      <button type="button" class="camera-capture-button" data-action="snap" :hidden="!view.cameraActive" :disabled="view.locked">
        {{ view.labels.takePhoto }}
      </button>
      <button type="button" class="camera-capture-button" data-action="switch" :hidden="!view.cameraActive" :disabled="view.locked">
        {{ view.labels.switchCamera }}
      </button>
      <button type="button" class="camera-capture-button" data-action="close" :hidden="!view.cameraActive && !view.cameraBusy" :disabled="view.locked">
        {{ view.labels.closeCamera }}
      </button>
      <button type="button" class="camera-capture-button" data-action="retake" :hidden="view.cameraActive || !view.hasPhoto" :disabled="view.locked">
        {{ view.labels.retake }}
      </button>
      <button type="button" class="camera-capture-button" data-action="upload" :disabled="view.locked">
        {{ view.labels.uploadPhoto }}
      </button>
      <button type="button" class="camera-capture-button" data-action="remove" :hidden="!view.hasPhoto" :disabled="view.locked">
        {{ view.labels.removePhoto }}
      </button>
    </div>
    <input
      :id="`${id}-file`"
      type="file"
      class="camera-capture-file"
      :accept="view.accept"
      capture="environment"
      :disabled="disabled"
      :required="view.behavior === 'native' && view.inputRequired"
      :aria-required="view.behavior === 'aria' && view.inputRequired ? 'true' : undefined"
      :aria-describedby="view.describedBy"
      :aria-invalid="view.error ? 'true' : undefined"
    />
    <input type="hidden" class="camera-capture-value" :name="name" :value="view.value" :disabled="disabled" />
    <p :id="`${id}-device-error`" class="camera-capture-device-error" role="alert" :hidden="!view.deviceError">{{ view.deviceError }}</p>
    <p v-if="description" :id="`${id}-description`" class="camera-capture-description">{{ description }}</p>
    <p :id="`${id}-error`" class="camera-capture-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    <p class="camera-capture-status" role="status">{{ view.status }}</p>
  </div>
</template>
