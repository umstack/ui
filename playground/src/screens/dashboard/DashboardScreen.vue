<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import { BarChart, DonutChart, LineChart } from '@umstack/vue/chart'
import { Select } from '@umstack/vue/select'
import { Stat } from '@umstack/vue/stat'
import ScreenFrame from '../ScreenFrame.vue'
import type { HeadingLevel, LoadScreen, ScreenLocale } from '../screen'
import { chartLabels, dashboardTexts, describeDashboard, loadDashboard, noDashboard, type DashboardData, type DashboardPeriod } from './dashboard'

const { locale = 'en', headingLevel = 1, load = loadDashboard } = defineProps<{
  locale?: ScreenLocale
  headingLevel?: HeadingLevel
  load?: LoadScreen<DashboardData>
}>()

const data = shallowRef(noDashboard)
const period = ref<DashboardPeriod>('week')
const texts = computed(() => dashboardTexts[locale])
const categories = computed(() => data.value[period.value].categories)
const view = computed(() => describeDashboard(data.value[period.value], locale))
</script>

<template>
  <ScreenFrame
    :title="texts.title" :subtitle="texts.subtitle" :empty-title="texts.emptyTitle" :empty-text="texts.emptyText"
    :locale="locale" :heading-level="headingLevel" :load="load" @data="data = $event"
  >
    <div class="screen-row">
      <Select :label="texts.period" :options="texts.periods" :value="period" @selection-change="period = $event as DashboardPeriod" />
    </div>
    <div class="screen-grid">
      <Stat v-for="card in view.cards" :key="card.label" v-bind="card" />
    </div>
    <div class="screen-grid screen-grid-wide">
      <LineChart :label="texts.visitsTitle" :categories="categories" :series="view.visits" :height="240" :locale="locale" :labels="chartLabels[locale]" />
      <BarChart :label="texts.finishedTitle" :categories="categories" :series="view.finished" :height="240" :locale="locale" :labels="chartLabels[locale]" />
      <DonutChart :label="texts.formatsTitle" :items="view.formats" :locale="locale" :labels="chartLabels[locale]" />
    </div>
  </ScreenFrame>
</template>
