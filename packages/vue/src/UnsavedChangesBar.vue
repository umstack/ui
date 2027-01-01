<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { UnsavedChangesBarController } from '@umstack/core'
import type { UnsavedChangesBarOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/unsaved-changes-bar'

const props = withDefaults(defineProps<UnsavedChangesBarOptions>(), {
  saving: undefined,
  disabled: undefined,
  hideDiscard: undefined,
  disableAnimation: undefined,
})
const i18n = useI18n()
const options = () => ({ ...props, i18n: props.i18n ?? i18n.value })
const root = ref<HTMLDivElement>()
let controller: UnsavedChangesBarController | undefined

onMounted(() => {
  controller = new UnsavedChangesBarController(root.value!, options)
  controller.connect()
})
watch(options, () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <div ref="root" class="unsaved-changes-bar" hidden />
</template>
