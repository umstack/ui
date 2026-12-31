<script setup lang="ts">
import '@umstack/core/css/toast'
import { openToastRegion } from '@umstack/core'
import type { ToastPlacement } from '@umstack/core/types'
import { onBeforeUnmount, onMounted, ref } from 'vue'

withDefaults(defineProps<{
  placement?: ToastPlacement
  label?: string
}>(), {
  label: 'Notifications',
})

const regionRef = ref<HTMLDivElement | null>(null)

defineExpose({ el: regionRef })

let close = () => {}
onMounted(() => { if (regionRef.value) close = openToastRegion(regionRef.value) })
onBeforeUnmount(() => close())
</script>

<template>
  <div
    ref="regionRef"
    class="toast-region"
    popover="manual"
    role="region"
    :aria-label="label"
    :data-placement="placement"
    aria-live="polite"
  >
    <slot />
  </div>
</template>
