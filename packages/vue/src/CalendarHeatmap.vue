<script setup lang="ts">
import { calendarHeatmapView } from '@umstack/core'
import type { CalendarHeatmapOptions } from '@umstack/core'
import ChartFrame from './ChartFrame.vue'
import { useI18n } from './i18n.js'

const props = defineProps<CalendarHeatmapOptions>()
const i18n = useI18n()
const create = (id: string, width?: number) => calendarHeatmapView({ ...props, locale: props.locale ?? i18n.value.locale, i18n: props.i18n ?? i18n.value }, id, width)
</script>
<template>
  <ChartFrame :create="create" />
</template>
