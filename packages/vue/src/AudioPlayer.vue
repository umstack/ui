<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { AudioPlayerController } from '@umstack/core'
import type { AudioMarker } from '@umstack/core'
import type { AudioPlayerProps } from './audio-player-types.js'
import '@umstack/core/css/audio-player'

const props = withDefaults(defineProps<AudioPlayerProps>(), {
  loop: undefined,
  muted: undefined,
  defaultMuted: undefined,
})
const emit = defineEmits<{
  playChange: [playing: boolean]
  timeChange: [time: number]
  'update:playbackRate': [rate: number]
  playbackRateChange: [rate: number]
  markerSelect: [marker: AudioMarker, index: number]
  error: [message: string]
}>()
const root = ref<HTMLElement>()
let controller: AudioPlayerController | undefined

onMounted(() => {
  controller = new AudioPlayerController(root.value!, () => ({
    ...props,
    onPlayChange(playing) { emit('playChange', playing) },
    onTimeChange(time) { emit('timeChange', time) },
    onPlaybackRateChange(rate) {
      emit('update:playbackRate', rate)
      emit('playbackRateChange', rate)
    },
    onMarkerSelect(marker, index) { emit('markerSelect', marker, index) },
    onError(message) { emit('error', message) },
  }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="audio-player" :aria-label="label ?? title"></section>
</template>
