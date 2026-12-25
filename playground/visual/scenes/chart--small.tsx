import { CalendarHeatmap, Heatmap, Sparkline } from '@umstack/react'
import { col, Col, type Scene } from '../scene'

const trend = [4, 6, null, 7, 9, 8]
const bars = [3, 0, null, 5, -2, 6]
const days = ['Monday', 'Tuesday']
const hours = ['08:30', '10:20', '12:10']
const load = [[0, 12, 40], [3, null, 25]]
const visits = Array.from({ length: 50 }, (_, index) => ({ date: new Date(Date.UTC(2026, 8, index + 1)).toISOString().slice(0, 10), value: index % 12 }))

export default {
  react: () => (
    <Col>
      <Sparkline label="Attendance" values={trend} />
      <Sparkline label="Balance" variant="bar" color={2} values={bars} />
      <Sparkline label="Next semester" values={[]} />
      <Heatmap label="Timetable load" description="Rooms in use" rows={days} columns={hours} values={load} />
      <CalendarHeatmap label="Library visits" start="2026-09-01" end="2026-11-30" firstDayOfWeek="mon" color={3} items={visits} />
    </Col>
  ),
  web: col(
    `<um-sparkline label="Attendance" values="${JSON.stringify(trend)}"></um-sparkline>`,
    `<um-sparkline label="Balance" variant="bar" color="2" values="${JSON.stringify(bars)}"></um-sparkline>`,
    '<um-sparkline label="Next semester"></um-sparkline>',
    `<um-heatmap label="Timetable load" description="Rooms in use" rows='${JSON.stringify(days)}' columns='${JSON.stringify(hours)}' values='${JSON.stringify(load)}'></um-heatmap>`,
    `<um-calendar-heatmap label="Library visits" start="2026-09-01" end="2026-11-30" first-day-of-week="mon" color="3" items='${JSON.stringify(visits)}'></um-calendar-heatmap>`,
  ),
} satisfies Scene
