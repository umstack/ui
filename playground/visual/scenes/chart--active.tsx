import { LineChart } from '@umstack/react'
import type { Scene } from '../scene'

const months = ['September', 'October', 'November']
const courses = [{ name: 'Day courses', values: [320, 342, 338] }, { name: 'Online courses', values: [210, 240, 262] }]

export default {
  steps: [{ press: 'Tab' }, { press: 'ArrowRight' }],
  react: () => <LineChart label="Course enrollment" categories={months} series={courses} height={200} />,
  web: `<um-line-chart label="Course enrollment" categories='${JSON.stringify(months)}' series='${JSON.stringify(courses)}' height="200"></um-line-chart>`,
} satisfies Scene
