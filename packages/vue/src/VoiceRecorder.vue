<script setup lang="ts">
import { computed, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue'
import { connectVoiceRecorder, syncVoiceRecorder, VoiceRecorderState } from '@umstack/core'
import type { VoiceRecorderProps } from './media-fields-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/voice-recorder'

const props = withDefaults(defineProps<VoiceRecorderProps>(), { variant: 'flat' })
const emit = defineEmits<{
  'update:value': [value: File | null]
  valueChange: [value: File | null]
}>()

const id = `${useId()}-voice-recorder`
const rootRef = ref<HTMLDivElement | null>(null)
const version = ref(0)
const i18n = useI18n()
const state = new VoiceRecorderState(id, { ...props, i18n: props.i18n ?? i18n.value })

const view = computed(() => {
  version.value
  state.sync({ ...props, i18n: props.i18n ?? i18n.value })
  return state.view
})

let disconnect = () => {}
const applyView = () => { if (rootRef.value) syncVoiceRecorder(rootRef.value, view.value) }

onMounted(() => {
  applyView()
  disconnect = connectVoiceRecorder(rootRef.value!, state, {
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
    class="voice-recorder"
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
    <label v-if="label" :id="`${id}-label`" :for="`${id}-file`" class="voice-recorder-label">{{ label }}</label>
    <div class="voice-recorder-panel">
      <div class="voice-recorder-meter">
        <span class="voice-recorder-indicator" aria-hidden="true" />
        <span class="voice-recorder-duration">{{ view.formattedDuration }}</span>
        <span class="voice-recorder-limit" :hidden="!view.formattedMaxDuration">
          {{ view.formattedMaxDuration ? `/ ${view.formattedMaxDuration}` : '' }}
        </span>
      </div>
      <p class="voice-recorder-empty" :hidden="view.active || view.hasAudio">{{ view.labels.empty }}</p>
      <audio
        class="voice-recorder-audio"
        controls
        :src="view.src || undefined"
        :aria-label="view.labels.playbackLabel"
        :hidden="view.active || !view.hasAudio"
      />
      <div class="voice-recorder-actions">
        <button type="button" class="voice-recorder-button" data-action="record" :hidden="view.active || view.hasAudio" :disabled="view.locked">
          {{ view.labels.record }}
        </button>
        <button type="button" class="voice-recorder-button" data-action="pause" :hidden="!view.recording || !view.canPause" :disabled="view.locked">
          {{ view.labels.pause }}
        </button>
        <button type="button" class="voice-recorder-button" data-action="resume" :hidden="!view.paused || !view.canPause" :disabled="view.locked">
          {{ view.labels.resume }}
        </button>
        <button type="button" class="voice-recorder-button" data-action="stop" :hidden="!view.active" :disabled="view.locked">
          {{ view.labels.stop }}
        </button>
        <button type="button" class="voice-recorder-button" data-action="rerecord" :hidden="view.active || !view.hasAudio" :disabled="view.locked">
          {{ view.labels.rerecord }}
        </button>
        <button type="button" class="voice-recorder-button" data-action="upload" :disabled="view.locked || view.active">
          {{ view.labels.uploadAudio }}
        </button>
        <button type="button" class="voice-recorder-button" data-action="remove" :hidden="view.active || !view.hasAudio" :disabled="view.locked">
          {{ view.labels.remove }}
        </button>
      </div>
    </div>
    <input
      :id="`${id}-file`"
      type="file"
      class="voice-recorder-file"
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
    <p :id="`${id}-device-error`" class="voice-recorder-device-error" role="alert" :hidden="!view.deviceError">{{ view.deviceError }}</p>
    <p v-if="description" :id="`${id}-description`" class="voice-recorder-description">{{ description }}</p>
    <p :id="`${id}-error`" class="voice-recorder-error" aria-live="polite" :hidden="!view.error">{{ view.error }}</p>
    <p class="voice-recorder-status" role="status">{{ view.status }}</p>
  </div>
</template>
