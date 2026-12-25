<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { buildWatermarkTile, observeWatermarkProtection } from '@umstack/core'
import type { WatermarkProps } from './small-display-types.js'
import '@umstack/core/css/watermark'

const props = defineProps<WatermarkProps>()
const host = ref<HTMLDivElement>()
const overlay = ref<HTMLDivElement>()
const version = ref(0)
let stopProtection: (() => void) | undefined

const tile = computed(() => buildWatermarkTile(props))

function bindProtection() {
  stopProtection?.()
  stopProtection = undefined
  if (props.protect && !tile.value.isEmpty && host.value) {
    stopProtection = observeWatermarkProtection(host.value, () => overlay.value ?? null, () => {
      version.value += 1
    })
  }
}

onMounted(bindProtection)
watch([() => props.protect, () => tile.value.isEmpty, version], bindProtection, { flush: 'post' })
onBeforeUnmount(() => stopProtection?.())
</script>

<template>
  <div ref="host" class="watermark" :data-full-page="fullPage ? '' : undefined">
    <div class="watermark-content"><slot /></div>
    <div
      v-if="!tile.isEmpty"
      :key="version"
      ref="overlay"
      class="watermark-overlay"
      aria-hidden="true"
      :style="tile.styleVars"
    />
  </div>
</template>
