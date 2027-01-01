<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { SelectionBarController } from '@umstack/core'
import type { SelectionBarOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/selection-bar'

const props = withDefaults(defineProps<SelectionBarOptions>(), {
  open: undefined,
  dismissOnEscape: undefined,
  disableAnimation: undefined,
})
const i18n = useI18n()
const options = () => ({ ...props, i18n: props.i18n ?? i18n.value })
const root = ref<HTMLDivElement>()
let controller: SelectionBarController | undefined

onMounted(() => {
  controller = new SelectionBarController(root.value!, options)
  controller.connect()
})
watch(options, () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <div ref="root" class="selection-bar" hidden>
    <div v-if="$slots.default" class="selection-bar-slot"><slot /></div>
  </div>
</template>
