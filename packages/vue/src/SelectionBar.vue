<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { SelectionBarController } from '@umstack/core'
import type { SelectionBarOptions } from '@umstack/core'
import '@umstack/core/css/selection-bar'

const props = withDefaults(defineProps<SelectionBarOptions>(), {
  open: undefined,
  dismissOnEscape: undefined,
  disableAnimation: undefined,
})
const root = ref<HTMLDivElement>()
let controller: SelectionBarController | undefined

onMounted(() => {
  controller = new SelectionBarController(root.value!, () => props)
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <div ref="root" class="selection-bar" hidden>
    <div v-if="$slots.default" class="selection-bar-slot"><slot /></div>
  </div>
</template>
