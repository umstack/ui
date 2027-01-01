<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { SwipeActionsController } from '@umstack/core'
import type { SwipeActionsOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/popover'
import '@umstack/core/css/swipe-actions'

const props = withDefaults(defineProps<SwipeActionsOptions>(), {
  disabled: undefined,
  disableAnimation: undefined,
})
const i18n = useI18n()
const options = () => ({ ...props, i18n: props.i18n ?? i18n.value })
const root = ref<HTMLDivElement>()
let controller: SwipeActionsController | undefined

onMounted(() => {
  controller = new SwipeActionsController(root.value!, options)
  controller.connect()
})
watch(options, () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <div ref="root" class="swipe-actions">
    <div class="swipe-actions-content"><slot /></div>
  </div>
</template>
