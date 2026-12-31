<script setup lang="ts">
import { barChartView } from '@umstack/core'
import type { BarChartOptions } from '@umstack/core'
import ChartFrame from './ChartFrame.vue'
import { useI18n } from './i18n.js'

const props = defineProps<BarChartOptions>()
const i18n = useI18n()
const create = (id: string, width?: number) => barChartView({ ...props, locale: props.locale ?? i18n.value.locale, i18n: props.i18n ?? i18n.value }, id, width)
</script>
<template>
  <ChartFrame :create="create" />
</template>
