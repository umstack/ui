<script setup lang="ts">
import { donutChartView } from '@umstack/core'
import type { DonutChartOptions } from '@umstack/core'
import ChartFrame from './ChartFrame.vue'
import { useI18n } from './i18n.js'

const props = defineProps<DonutChartOptions>()
const i18n = useI18n()
const create = (id: string) => donutChartView({ ...props, locale: props.locale ?? i18n.value.locale, i18n: props.i18n ?? i18n.value }, id)
</script>
<template>
  <ChartFrame :create="create" />
</template>
