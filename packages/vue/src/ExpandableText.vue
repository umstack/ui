<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ExpandableTextController } from '@umstack/core'
import type { ExpandableTextProps } from './code-and-text-types.js'
import '@umstack/core/css/expandable-text'

const props = withDefaults(defineProps<ExpandableTextProps>(), {
  expanded: undefined,
  defaultExpanded: undefined,
})
const emit = defineEmits<{
  'update:expanded': [expanded: boolean]
  expandedChange: [expanded: boolean]
}>()
const root = ref<HTMLDivElement>()
let controller: ExpandableTextController | undefined

onMounted(() => {
  controller = new ExpandableTextController(root.value!, () => ({
    ...props,
    onExpandedChange(expanded) {
      emit('update:expanded', expanded)
      emit('expandedChange', expanded)
    },
  }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <div ref="root" class="expandable-text"></div>
</template>
