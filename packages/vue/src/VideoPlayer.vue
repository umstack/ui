<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { VideoPlayerController } from '@umstack/core'
import type { VideoCaptionTrack } from '@umstack/core'
import type { VideoPlayerProps } from './video-player-types.js'
import '@umstack/core/css/video-player'

const props = withDefaults(defineProps<VideoPlayerProps>(), {
  captionsEnabled: undefined,
  defaultCaptionsEnabled: undefined,
  loop: undefined,
  muted: undefined,
  defaultMuted: undefined,
  playsInline: undefined,
  showTranscript: undefined,
})
const emit = defineEmits<{
  playChange: [playing: boolean]
  timeChange: [time: number]
  captionsChange: [enabled: boolean, track: VideoCaptionTrack | null]
  'update:playbackRate': [rate: number]
  playbackRateChange: [rate: number]
  fullscreenChange: [fullscreen: boolean]
  error: [message: string]
}>()
const root = ref<HTMLElement>()
let controller: VideoPlayerController | undefined

onMounted(() => {
  controller = new VideoPlayerController(root.value!, () => ({
    ...props,
    onPlayChange(playing) { emit('playChange', playing) },
    onTimeChange(time) { emit('timeChange', time) },
    onCaptionsChange(enabled, track) { emit('captionsChange', enabled, track) },
    onPlaybackRateChange(rate) {
      emit('update:playbackRate', rate)
      emit('playbackRateChange', rate)
    },
    onFullscreenChange(fullscreen) { emit('fullscreenChange', fullscreen) },
    onError(message) { emit('error', message) },
  }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="video-player" :aria-label="label ?? title"></section>
</template>
