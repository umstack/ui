import { Card, CardBody, CardHeader } from '@umstack/solid/card'
import { KeyValue, KeyValueItem } from '@umstack/solid/key-value'
import { LineChart } from '@umstack/solid/chart'
import { Stat } from '@umstack/solid/stat'
import '@umstack/core/css'

const revenueSeries = [{ name: 'Revenue', values: [120, 145, 160, 190] }]
const months = ['Jan', 'Feb', 'Mar', 'Apr']

export function AnalyticsOverview() {
  return (
    <Card>
      <CardHeader>Quarterly overview</CardHeader>
      <CardBody>
        <Stat label="Active teams" value="1,248" />
        <Stat label="New this month" value="86" />
        <LineChart label="Monthly revenue" categories={months} series={revenueSeries} />
        <KeyValue>
          <KeyValueItem label="Reporting period">Q1 2026</KeyValueItem>
          <KeyValueItem label="Region">EU / UA</KeyValueItem>
        </KeyValue>
      </CardBody>
    </Card>
  )
}
