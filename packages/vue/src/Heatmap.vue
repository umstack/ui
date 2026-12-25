<script setup lang="ts">
import { heatmapView } from '@umstack/core'
import type { HeatmapOptions } from '@umstack/core'
import ChartFrame from './ChartFrame.vue'

const props = defineProps<HeatmapOptions>()
const create = (id: string, width?: number) => heatmapView(props, id, width)
</script>
<template>
  <ChartFrame :create="create" />
</template>
