<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import { Button } from '@umstack/vue/button'
import { BarChart } from '@umstack/vue/chart'
import { Select } from '@umstack/vue/select'
import { Stat } from '@umstack/vue/stat'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/vue/table'
import ScreenFrame from '../ScreenFrame.vue'
import { formatDate, nextLevel, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { describeReport, loadReport, noReport, reportChartLabels, reportTexts, selectPeriod, type ReportData } from './report'
import './report.css'

const { locale = 'en', headingLevel = 1, load = loadReport } = defineProps<{
  locale?: ScreenLocale
  headingLevel?: HeadingLevel
  load?: LoadScreen<ReportData>
}>()

const data = shallowRef(noReport)
const selected = ref('')
const texts = computed(() => reportTexts[locale])
const period = computed(() => selectPeriod(data.value, selected.value))
const view = computed(() => describeReport(period.value, locale))
const print = () => window.print()
</script>

<template>
  <ScreenFrame
    :title="texts.title" :subtitle="texts.subtitle" :empty-title="texts.emptyTitle" :empty-text="texts.emptyText"
    :locale="locale" :heading-level="headingLevel" :load="load" @data="data = $event"
  >
    <div class="screen-row screen-row-end">
      <Select :label="texts.period" :options="data.periods" :value="period.value" @selection-change="selected = $event" />
      <Button color="primary" @click="print">{{ texts.print }}</Button>
    </div>
    <article class="screen-stack screen-print">
      <component :is="`h${nextLevel(headingLevel)}`" class="screen-heading">{{ texts.heading(period.label) }}</component>
      <p class="screen-text">{{ texts.created(formatDate(locale, data.created)) }}</p>
      <div class="screen-grid">
        <Stat v-for="card in view.cards" :key="card.label" v-bind="card" />
      </div>
      <BarChart :label="texts.chart" :categories="texts.faculties" :series="view.series" :height="240" :locale="locale" :labels="reportChartLabels[locale]" />
      <Table :aria-label="texts.table">
        <TableHeader>
          <TableRow>
            <TableColumn>{{ texts.course }}</TableColumn>
            <TableColumn>{{ texts.students }}</TableColumn>
            <TableColumn>{{ texts.finished }}</TableColumn>
            <TableColumn>{{ texts.grade }}</TableColumn>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="row in view.rows" :key="row.id">
            <TableCell>{{ row.course }}</TableCell>
            <TableCell>{{ row.students }}</TableCell>
            <TableCell>{{ row.finished }}</TableCell>
            <TableCell>{{ row.grade }}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell><strong>{{ texts.total }}</strong></TableCell>
            <TableCell><strong>{{ view.totals.students }}</strong></TableCell>
            <TableCell><strong>{{ view.totals.finished }}</strong></TableCell>
            <TableCell><strong>{{ view.totals.grade }}</strong></TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </article>
  </ScreenFrame>
</template>
