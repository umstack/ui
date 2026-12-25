<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { buildWatermarkTile, observeWatermarkProtection } from '@umstack/core'
import type { WatermarkProps } from './small-display-types.js'
import '@umstack/core/css/watermark'

const props = defineProps<WatermarkProps>()
const host = ref<HTMLDivElement | null>(null)
const overlay = ref<HTMLDivElement | null>(null)
let stopProtection: (() => void) | undefined

const tile = computed(() => buildWatermarkTile(props))

function bindProtection() {
  stopProtection?.()
  stopProtection = props.protect && !tile.value.isEmpty
    ? observeWatermarkProtection(host.value!, () => overlay.value, () => tile.value.styleVars)
    : undefined
}

onMounted(bindProtection)
watch([() => props.protect, () => tile.value.isEmpty], bindProtection, { flush: 'post' })
onUnmounted(() => stopProtection?.())
</script>

<template>
  <div ref="host" class="watermark" :data-full-page="fullPage ? '' : undefined">
    <div class="watermark-content"><slot /></div>
    <div
      v-if="!tile.isEmpty"
      ref="overlay"
      class="watermark-overlay"
      aria-hidden="true"
      :style="tile.styleVars"
    />
  </div>
</template>
