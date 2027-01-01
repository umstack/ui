<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { PullToRefreshController } from '@umstack/core'
import type { PullToRefreshOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/pull-to-refresh'

const props = withDefaults(defineProps<PullToRefreshOptions>(), {
  refreshing: undefined,
  disabled: undefined,
  showRefreshButton: undefined,
  disableAnimation: undefined,
})
const i18n = useI18n()
const options = () => ({ ...props, i18n: props.i18n ?? i18n.value })
const root = ref<HTMLDivElement>()
let controller: PullToRefreshController | undefined

onMounted(() => {
  controller = new PullToRefreshController(root.value!, options)
  controller.connect()
})
watch(options, () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <div ref="root" class="pull-to-refresh">
    <div class="pull-to-refresh-content"><slot /></div>
  </div>
</template>
