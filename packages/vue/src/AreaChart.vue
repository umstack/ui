<script setup lang="ts">
import { areaChartView } from '@umstack/core'
import type { AreaChartOptions } from '@umstack/core'
import ChartFrame from './ChartFrame.vue'
import { useI18n } from './i18n.js'

// Vue reads an absent boolean prop as false.
const props = withDefaults(defineProps<AreaChartOptions>(), { zeroBaseline: true })
const i18n = useI18n()
const create = (id: string, width?: number) => areaChartView({ ...props, locale: props.locale ?? i18n.value.locale, i18n: props.i18n ?? i18n.value }, id, width)
</script>
<template>
  <ChartFrame :create="create" />
</template>
