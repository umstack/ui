/** @jsxImportSource @solidjs/web */
import { createMemo, createSignal, For } from 'solid-js'
import { Button } from '@umstack/solid/button'
import { BarChart } from '@umstack/solid/chart'
import { Select } from '@umstack/solid/select'
import { Stat } from '@umstack/solid/stat'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/solid/table'
import { ScreenFrame, ScreenHeading } from '../solid-screen'
import { formatDate, nextLevel, type ScreenProps } from '../screen'
import { describeReport, loadReport, noReport, reportChartLabels, reportTexts, selectPeriod, type ReportData } from './report'
import './report.css'

export function ReportScreen(props: ScreenProps<ReportData>) {
  const locale = () => props.locale ?? 'en'
  const level = () => props.headingLevel ?? 1
  const texts = () => reportTexts[locale()]
  const [data, setData] = createSignal(noReport)
  const [selected, setSelected] = createSignal('')
  const period = () => selectPeriod(data(), selected())
  const view = createMemo(() => describeReport(period(), locale()))

  return (
    <ScreenFrame {...texts()} locale={locale()} headingLevel={level()} load={props.load ?? loadReport} onData={setData}>
      <div class="screen-row screen-row-end">
        <Select label={texts().period} options={data().periods} value={period().value} onSelectionChange={value => setSelected(value)} />
        <Button color="primary" onClick={() => window.print()}>{texts().print}</Button>
      </div>
      <article class="screen-stack screen-print">
        <ScreenHeading level={nextLevel(level())}>{texts().heading(period().label)}</ScreenHeading>
        <p class="screen-text">{texts().created(formatDate(locale(), data().created))}</p>
        <div class="screen-grid">
          <For each={view().cards}>{card => <Stat {...card} />}</For>
        </div>
        <BarChart label={texts().chart} categories={texts().faculties} series={view().series} height={240} locale={locale()} labels={reportChartLabels[locale()]} />
        <Table aria-label={texts().table}>
          <TableHeader>
            <TableRow>
              <TableColumn>{texts().course}</TableColumn>
              <TableColumn>{texts().students}</TableColumn>
              <TableColumn>{texts().finished}</TableColumn>
              <TableColumn>{texts().grade}</TableColumn>
            </TableRow>
          </TableHeader>
          <TableBody>
            <For each={view().rows}>
              {row => (
                <TableRow>
                  <TableCell>{row.course}</TableCell>
                  <TableCell>{row.students}</TableCell>
                  <TableCell>{row.finished}</TableCell>
                  <TableCell>{row.grade}</TableCell>
                </TableRow>
              )}
            </For>
            <TableRow>
              <TableCell><strong>{texts().total}</strong></TableCell>
              <TableCell><strong>{view().totals.students}</strong></TableCell>
              <TableCell><strong>{view().totals.finished}</strong></TableCell>
              <TableCell><strong>{view().totals.grade}</strong></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </article>
    </ScreenFrame>
  )
}
