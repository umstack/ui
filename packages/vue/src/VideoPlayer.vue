<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { VideoPlayerController, videoPlayerView } from '@umstack/core'
import type { VideoCaptionTrack } from '@umstack/core'
import type { VideoPlayerProps } from './video-player-types.js'
import { useI18n } from './i18n.js'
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
  'update:muted': [muted: boolean]
  mutedChange: [muted: boolean]
  fullscreenChange: [fullscreen: boolean]
  error: [message: string]
}>()
const contextI18n = useI18n()
const options = computed(() => ({ ...props, i18n: props.i18n ?? contextI18n.value }))
const view = computed(() => videoPlayerView(options.value))
// `v-once`: the first render only, also on the server. After that the controller owns everything inside the root.
const root = ref<HTMLElement>()
let controller: VideoPlayerController | undefined

onMounted(() => {
  controller = new VideoPlayerController(root.value!, () => ({
    ...options.value,
    onPlayChange(playing) { emit('playChange', playing) },
    onTimeChange(time) { emit('timeChange', time) },
    onCaptionsChange(enabled, track) { emit('captionsChange', enabled, track) },
    onPlaybackRateChange(rate) {
      emit('update:playbackRate', rate)
      emit('playbackRateChange', rate)
    },
    onMutedChange(muted) {
      emit('update:muted', muted)
      emit('mutedChange', muted)
    },
    onFullscreenChange(fullscreen) { emit('fullscreenChange', fullscreen) },
    onError(message) { emit('error', message) },
  }))
  controller.connect()
})
watch(options, () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="video-player" :aria-label="view.label">
    <div v-once class="video-player-stage">
      <video
        class="video-player-media"
        controls
        :playsinline="playsInline ?? true"
        :preload="view.preload"
        :poster="view.poster"
        :crossorigin="crossOrigin"
        :src="view.src"
      >
        <track
          v-for="(track, position) in view.tracks"
          :key="position"
          :kind="track.kind"
          :srclang="track.srcLang"
          :label="track.label"
          :src="track.src"
          :default="track.default"
        />
      </video>
    </div>
  </section>
</template>
