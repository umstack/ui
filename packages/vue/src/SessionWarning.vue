<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { SessionWarningController } from '@umstack/core'
import type { SessionWarningOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/alert-dialog'
import '@umstack/core/css/session-warning'

const props = withDefaults(defineProps<SessionWarningOptions>(), {
  extending: undefined,
  queue: undefined,
  disableAnimation: undefined,
})
const i18n = useI18n()
const options = () => ({ ...props, i18n: props.i18n ?? i18n.value })
const root = ref<HTMLDivElement>()
let controller: SessionWarningController | undefined

onMounted(() => {
  controller = new SessionWarningController(root.value!, options)
  controller.connect()
})
watch(options, () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <div ref="root" data-session-warning-root />
</template>
