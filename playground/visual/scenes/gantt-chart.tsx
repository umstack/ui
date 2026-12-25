import { GanttChart } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const tasks = [
  { id: 'syllabus', title: 'Approve syllabus', start: '2026-09-01', end: '2026-09-04', progress: 100, color: 'success' as const },
  { id: 'slides', title: 'Prepare lectures', start: '2026-09-05', end: '2026-09-10', progress: 60, dependencies: ['syllabus'], color: 'primary' as const },
  { id: 'launch', title: 'Semester launch', start: '2026-09-12', milestone: true, dependencies: ['slides'] },
]

export default {
  react: () => (
    <Pair>
      <GanttChart label="Day scale plan" tasks={tasks} today="2026-09-08" locale="en-US" />
      <GanttChart label="Week scale plan" readOnly defaultScale="week" tasks={tasks} today="2026-09-08" locale="en-US" />
    </Pair>
  ),
  web: pair(
    `<um-gantt-chart style="display:block" label="Day scale plan" today="2026-09-08" locale="en-US" tasks='${JSON.stringify(tasks)}'></um-gantt-chart>`,
    `<um-gantt-chart style="display:block" label="Week scale plan" read-only default-scale="week" today="2026-09-08" locale="en-US" tasks='${JSON.stringify(tasks)}'></um-gantt-chart>`,
  ),
} satisfies Scene
