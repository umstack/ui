import { PivotTable } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const rows = ['faculty', 'department']
const columns = ['semester']
const data = [
  { faculty: 'Computer Science', department: 'AI Systems', semester: 'Autumn', students: 145 },
  { faculty: 'Computer Science', department: 'Software Eng.', semester: 'Autumn', students: 210 },
  { faculty: 'Computer Science', department: 'AI Systems', semester: 'Spring', students: 130 },
  { faculty: 'Mathematics', department: 'Algebra', semester: 'Autumn', students: 92 },
  { faculty: 'Mathematics', department: 'Algebra', semester: 'Spring', students: 88 },
]

export default {
  react: () => (
    <Pair>
      <PivotTable label="Course enrollment pivot" data={data} rows={rows} columns={columns} valueField="students" defaultExpandedKeys={['Computer Science']} />
      <PivotTable label="Course enrollment pivot" data={data} rows={rows} columns={columns} valueField="students" defaultAggregator="avg" />
    </Pair>
  ),
  web: pair(
    `<um-pivot-table style="display:block" label="Course enrollment pivot" value-field="students" data='${JSON.stringify(data)}' rows='${JSON.stringify(rows)}' columns='${JSON.stringify(columns)}'></um-pivot-table>`,
    `<um-pivot-table style="display:block" label="Course enrollment pivot" value-field="students" default-aggregator="avg" data='${JSON.stringify(data)}' rows='${JSON.stringify(rows)}' columns='${JSON.stringify(columns)}'></um-pivot-table>`,
  ),
} satisfies Scene
