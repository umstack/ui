<script lang="ts">
  import { Button } from '@umstack/svelte/button'
  import { BarChart } from '@umstack/svelte/chart'
  import { Select } from '@umstack/svelte/select'
  import { Stat } from '@umstack/svelte/stat'
  import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/svelte/table'
  import ScreenFrame from '../ScreenFrame.svelte'
  import { formatDate, nextLevel, type ScreenProps } from '../screen'
  import { describeReport, loadReport, noReport, reportChartLabels, reportTexts, selectPeriod, type ReportData } from './report'
  import './report.css'

  let { locale = 'en', headingLevel = 1, load = loadReport }: ScreenProps<ReportData> = $props()

  let data = $state.raw(noReport)
  let selected = $state('')
  const texts = $derived(reportTexts[locale])
  const period = $derived(selectPeriod(data, selected))
  const view = $derived(describeReport(period, locale))
</script>

<ScreenFrame {...texts} {locale} {headingLevel} {load} onData={loaded => { data = loaded }}>
  <div class="screen-row screen-row-end">
    <Select label={texts.period} options={data.periods} value={period.value} onSelectionChange={value => { selected = value }} />
    <Button color="primary" onclick={() => window.print()}>{texts.print}</Button>
  </div>
  <article class="screen-stack screen-print">
    <svelte:element this={`h${nextLevel(headingLevel)}`} class="screen-heading">{texts.heading(period.label)}</svelte:element>
    <p class="screen-text">{texts.created(formatDate(locale, data.created))}</p>
    <div class="screen-grid">
      {#each view.cards as card (card.label)}<Stat {...card} />{/each}
    </div>
    <BarChart label={texts.chart} categories={texts.faculties} series={view.series} height={240} {locale} labels={reportChartLabels[locale]} />
    <Table aria-label={texts.table}>
      <TableHeader>
        <TableRow>
          <TableColumn>{texts.course}</TableColumn>
          <TableColumn>{texts.students}</TableColumn>
          <TableColumn>{texts.finished}</TableColumn>
          <TableColumn>{texts.grade}</TableColumn>
        </TableRow>
      </TableHeader>
      <TableBody>
        {#each view.rows as row (row.id)}
          <TableRow>
            <TableCell>{row.course}</TableCell>
            <TableCell>{row.students}</TableCell>
            <TableCell>{row.finished}</TableCell>
            <TableCell>{row.grade}</TableCell>
          </TableRow>
        {/each}
        <TableRow>
          <TableCell><strong>{texts.total}</strong></TableCell>
          <TableCell><strong>{view.totals.students}</strong></TableCell>
          <TableCell><strong>{view.totals.finished}</strong></TableCell>
          <TableCell><strong>{view.totals.grade}</strong></TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </article>
</ScreenFrame>
