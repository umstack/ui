<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { PullToRefreshController } from '@umstack/core'
import type { PullToRefreshOptions } from '@umstack/core'
import '@umstack/core/css/pull-to-refresh'

const props = withDefaults(defineProps<PullToRefreshOptions>(), {
  refreshing: undefined,
  disabled: undefined,
  showRefreshButton: undefined,
  disableAnimation: undefined,
})
const root = ref<HTMLDivElement>()
let controller: PullToRefreshController | undefined

onMounted(() => {
  controller = new PullToRefreshController(root.value!, () => props)
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <div ref="root" class="pull-to-refresh">
    <div class="pull-to-refresh-content"><slot /></div>
  </div>
</template>
