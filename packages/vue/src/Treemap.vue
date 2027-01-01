<script setup lang="ts">
import { treemapView } from '@umstack/core'
import type { ChartExportFormat, ChartZoomViewport, TreemapOptions } from '@umstack/core'
import ChartShapeFrame from './ChartShapeFrame.vue'
import { useI18n } from './i18n.js'
import '@umstack/core/css/treemap'

const props = defineProps<TreemapOptions>()
const emit = defineEmits<{ export: [format: ChartExportFormat, filename: string] }>()
const i18n = useI18n()
const create = (id: string, width?: number, zoom?: ChartZoomViewport) => treemapView({ ...props, i18n: props.i18n ?? i18n.value }, id, width, zoom)
</script>
<template>
  <ChartShapeFrame :create="create" @export="(f, n) => emit('export', f, n)" />
</template>
