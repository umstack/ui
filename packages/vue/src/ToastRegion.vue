<script setup lang="ts">
import '@umstack/core/css/toast'
import type { ToastPlacement } from '@umstack/core/types'
import { onMounted, onUnmounted, ref } from 'vue'

withDefaults(defineProps<{
  placement?: ToastPlacement
  label?: string
}>(), {
  label: 'Notifications',
})

const regionRef = ref<HTMLDivElement | null>(null)

onMounted(() => {
  try {
    if (regionRef.value && !regionRef.value.matches(':popover-open')) {
      regionRef.value.showPopover()
    }
  } catch {}
})

onUnmounted(() => {
  try {
    if (regionRef.value?.matches(':popover-open')) {
      regionRef.value.hidePopover()
    }
  } catch {}
})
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
