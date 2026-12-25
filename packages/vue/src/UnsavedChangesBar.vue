<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { UnsavedChangesBarController } from '@umstack/core'
import type { UnsavedChangesBarOptions } from '@umstack/core'
import '@umstack/core/css/unsaved-changes-bar'

const props = withDefaults(defineProps<UnsavedChangesBarOptions>(), {
  saving: undefined,
  disabled: undefined,
  hideDiscard: undefined,
  disableAnimation: undefined,
})
const root = ref<HTMLDivElement>()
let controller: UnsavedChangesBarController | undefined

onMounted(() => {
  controller = new UnsavedChangesBarController(root.value!, () => props)
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <div ref="root" class="unsaved-changes-bar" hidden />
</template>
