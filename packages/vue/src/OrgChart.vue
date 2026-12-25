<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { OrgChartController } from '@umstack/core'
import type { OrgChartNode, OrgChartOptions } from '@umstack/core'
import type { OrgChartProps } from './org-chart-types.js'
import { useServerView } from './server-view.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/org-chart'

const props = defineProps<OrgChartProps>()
const emit = defineEmits<{
  'update:selectedKeys': [keys: string[]]
  selectionChange: [keys: string[]]
  'update:expandedKeys': [keys: string[]]
  expandedChange: [keys: string[]]
  action: [node: OrgChartNode]
}>()
const root = ref<HTMLElement>()
let controller: OrgChartController | undefined

const contextI18n = useI18n()
const options = (): OrgChartOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n.value,
  onSelectionChange(keys) { emit('update:selectedKeys', keys); emit('selectionChange', keys) },
  onExpandedChange(keys) { emit('update:expandedKeys', keys); emit('expandedChange', keys) },
  onAction(node) { emit('action', node) },
})
const server = useServerView(() => new OrgChartController(null, options))
onMounted(() => {
  controller = new OrgChartController(root.value!, options)
  controller.connect()
})
watch(() => ({ ...props, contextI18n: contextI18n.value }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="org-chart" v-bind="server?.attributes" :aria-label="label" v-html="server?.html"></section>
</template>
