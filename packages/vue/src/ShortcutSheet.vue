<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ShortcutSheetController } from '@umstack/core'
import type { ShortcutSheetOptions } from '@umstack/core'
import '@umstack/core/css/modal'
import '@umstack/core/css/kbd'
import '@umstack/core/css/shortcut-sheet'

const props = withDefaults(defineProps<ShortcutSheetOptions>(), {
  open: undefined,
  defaultOpen: undefined,
  hotkey: undefined,
  searchable: undefined,
  queue: undefined,
  disableAnimation: undefined,
})
const root = ref<HTMLDivElement>()
let controller: ShortcutSheetController | undefined

onMounted(() => {
  controller = new ShortcutSheetController(root.value!, () => props)
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <div ref="root" style="display: contents" />
</template>
