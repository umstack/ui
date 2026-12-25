<script setup lang="ts">
import '@umstack/core/css/toast'
import type { ToastPlacement } from '@umstack/core/types'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from './i18n.js'

const i18n = useI18n()

defineProps<{
  placement?: ToastPlacement
  label?: string
}>()

const regionRef = ref<HTMLDivElement | null>(null)

defineExpose({ el: regionRef })

onMounted(() => {
  try {
    if (regionRef.value && !regionRef.value.matches(':popover-open')) {
      regionRef.value.showPopover()
    }
  } catch {}
})

onBeforeUnmount(() => {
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
    :dir="i18n.hasProvider ? i18n.direction : undefined"
    popover="manual"
    role="region"
    :aria-label="label ?? i18n.t('toast.notifications', 'Notifications')"
    :data-placement="placement"
    aria-live="polite"
  >
    <slot />
  </div>
</template>
