<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { SwipeActionsController } from '@umstack/core'
import type { SwipeActionsOptions } from '@umstack/core'
import '@umstack/core/css/popover'
import '@umstack/core/css/swipe-actions'

const props = withDefaults(defineProps<SwipeActionsOptions>(), {
  disabled: undefined,
  disableAnimation: undefined,
})
const root = ref<HTMLDivElement>()
let controller: SwipeActionsController | undefined

onMounted(() => {
  controller = new SwipeActionsController(root.value!, () => props)
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <div ref="root" class="swipe-actions">
    <div class="swipe-actions-content"><slot /></div>
  </div>
</template>
