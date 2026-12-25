/** @jsxImportSource @remix-run/component */
import { on, type Handle } from '@remix-run/component'
import { Button } from '@umstack/remix/button'
import { BarChart } from '@umstack/remix/chart'
import { Select } from '@umstack/remix/select'
import { Stat } from '@umstack/remix/stat'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/remix/table'
import { ScreenFrame, ScreenHeading } from '../remix-screen'
import { formatDate, nextLevel, type ScreenProps } from '../screen'
import { describeReport, loadReport, noReport, reportChartLabels, reportTexts, selectPeriod, type ReportData } from './report'
import './report.css'

export function ReportScreen(handle: Handle<ScreenProps<ReportData>>) {
  let data = noReport
  let selected = ''

  return () => {
    const { locale = 'en', headingLevel = 1, load = loadReport } = handle.props
    const texts = reportTexts[locale]
    const period = selectPeriod(data, selected)
    const { cards, rows, series, totals } = describeReport(period, locale)
    return (
      <ScreenFrame
        {...texts}
        locale={locale}
        headingLevel={headingLevel}
        load={load}
        onData={(loaded: ReportData) => {
          data = loaded
          void handle.update()
        }}
      >
        <div class="screen-stack">
          <div class="screen-row screen-row-end">
            <Select
              setup={{ labelPlacement: 'outside' }}
              label={texts.period}
              options={data.periods}
              value={period.value}
              onSelectionChange={(value: string) => {
                selected = value
                void handle.update()
              }}
            />
            <Button setup={{ color: 'primary' }} mix={on('click', () => window.print())}>{texts.print}</Button>
          </div>
          <article class="screen-stack screen-print">
            <ScreenHeading level={nextLevel(headingLevel)}>{texts.heading(period.label)}</ScreenHeading>
            <p class="screen-text">{texts.created(formatDate(locale, data.created))}</p>
            <div class="screen-grid">
              {cards.map(card => <Stat key={card.label} label={card.label} value={card.value} />)}
            </div>
            <BarChart label={texts.chart} categories={texts.faculties} series={series} height={240} locale={locale} labels={reportChartLabels[locale]} />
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
                {rows.map(row => (
                  <TableRow key={row.id}>
                    <TableCell>{row.course}</TableCell>
                    <TableCell>{row.students}</TableCell>
                    <TableCell>{row.finished}</TableCell>
                    <TableCell>{row.grade}</TableCell>
                  </TableRow>
                ))}
                <TableRow key="total">
                  <TableCell><strong>{texts.total}</strong></TableCell>
                  <TableCell><strong>{totals.students}</strong></TableCell>
                  <TableCell><strong>{totals.finished}</strong></TableCell>
                  <TableCell><strong>{totals.grade}</strong></TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </article>
        </div>
      </ScreenFrame>
    )
  }
}
