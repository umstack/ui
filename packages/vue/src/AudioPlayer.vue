<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { AudioPlayerController, audioPlayerView } from '@umstack/core'
import type { AudioMarker } from '@umstack/core'
import type { AudioPlayerProps } from './audio-player-types.js'
import { useI18n } from './i18n.js'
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
  'update:muted': [muted: boolean]
  mutedChange: [muted: boolean]
  markerSelect: [marker: AudioMarker, index: number]
  error: [message: string]
}>()
const contextI18n = useI18n()
const options = computed(() => ({ ...props, i18n: props.i18n ?? contextI18n.value }))
const view = computed(() => audioPlayerView(options.value))
// `v-once`: the first render only, also on the server. After that the controller owns everything inside the root.
const initial = view.value
const root = ref<HTMLElement>()
let controller: AudioPlayerController | undefined

onMounted(() => {
  controller = new AudioPlayerController(root.value!, () => ({
    ...options.value,
    onPlayChange(playing) { emit('playChange', playing) },
    onTimeChange(time) { emit('timeChange', time) },
    onPlaybackRateChange(rate) {
      emit('update:playbackRate', rate)
      emit('playbackRateChange', rate)
    },
    onMutedChange(muted) {
      emit('update:muted', muted)
      emit('mutedChange', muted)
    },
    onMarkerSelect(marker, index) { emit('markerSelect', marker, index) },
    onError(message) { emit('error', message) },
  }))
  controller.connect()
})
watch(options, () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="audio-player" :aria-label="view.label">
    <div v-if="initial.title || initial.subtitle" v-once class="audio-player-header">
      <p v-if="view.title" class="audio-player-title">{{ view.title }}</p>
      <p v-if="view.subtitle" class="audio-player-subtitle">{{ view.subtitle }}</p>
    </div>
    <audio v-once class="audio-player-media" controls :preload="view.preload" :src="view.src"></audio>
  </section>
</template>
