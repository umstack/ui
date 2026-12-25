/** @jsxImportSource react */
import { useState } from 'react'
import { Button } from '@umstack/react/button'
import { BarChart } from '@umstack/react/chart'
import { Select } from '@umstack/react/select'
import { Stat } from '@umstack/react/stat'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/react/table'
import { ScreenFrame, ScreenHeading } from '../react-screen'
import { formatDate, nextLevel, type ScreenProps } from '../screen'
import { describeReport, loadReport, noReport, reportChartLabels, reportTexts, selectPeriod, type ReportData } from './report'
import './report.css'

export function ReportScreen({ locale = 'en', headingLevel = 1, load = loadReport }: ScreenProps<ReportData>) {
  const texts = reportTexts[locale]
  const [data, setData] = useState(noReport)
  const [selected, setSelected] = useState('')
  const period = selectPeriod(data, selected)
  const { cards, rows, series, totals } = describeReport(period, locale)

  return (
    <ScreenFrame {...texts} locale={locale} headingLevel={headingLevel} load={load} onData={setData}>
      <div className="screen-row screen-row-end">
        <Select label={texts.period} options={data.periods} value={period.value} onSelectionChange={setSelected} />
        <Button color="primary" onClick={() => window.print()}>{texts.print}</Button>
      </div>
      <article className="screen-stack screen-print">
        <ScreenHeading level={nextLevel(headingLevel)}>{texts.heading(period.label)}</ScreenHeading>
        <p className="screen-text">{texts.created(formatDate(locale, data.created))}</p>
        <div className="screen-grid">
          {cards.map(card => <Stat key={card.label} {...card} />)}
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
            <TableRow>
              <TableCell><strong>{texts.total}</strong></TableCell>
              <TableCell><strong>{totals.students}</strong></TableCell>
              <TableCell><strong>{totals.finished}</strong></TableCell>
              <TableCell><strong>{totals.grade}</strong></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </article>
    </ScreenFrame>
  )
}
