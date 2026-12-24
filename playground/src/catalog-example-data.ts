import type { AutocompleteItem, DonutChartItem, SemanticColor } from '@umstack/core'

/** Components that every framework mounts from its `*-catalog-examples` module. */
export type CatalogKind =
  | 'stack' | 'grid' | 'container' | 'aspect-ratio' | 'timeline' | 'key-value' | 'banner'
  | 'floating-action' | 'sidebar-nav' | 'calendar' | 'date-input' | 'multi-autocomplete'
  | 'checkbox-group' | 'pagination' | 'hooks' | 'line-chart' | 'bar-chart' | 'donut-chart'

/** One set of sample content, so the framework demos stay comparable. */
export const courses: [string, ...string[]] = ['Algebra', 'Biology', 'Chemistry', 'History']
type Milestone = { title: string; time: string; description: string; color: SemanticColor }
export const milestones: [Milestone, Milestone, Milestone] = [
  { title: 'Draft created', time: '1 September', description: 'The syllabus was added.', color: 'default' },
  { title: 'Approved', time: '5 September', description: 'The department approved the plan.', color: 'success' },
  { title: 'Enrollment opens', time: '12 September', description: 'Students can join.', color: 'primary' },
]
export const courseDetails = [
  { label: 'Teacher', value: 'Olena Koval' },
  { label: 'Credits', value: '4' },
  { label: 'Language', value: 'Ukrainian' },
]
export const cities: AutocompleteItem[] = [
  { value: 'kyiv', label: 'Kyiv' },
  { value: 'lviv', label: 'Lviv' },
  { value: 'odesa', label: 'Odesa' },
  { value: 'kharkiv', label: 'Kharkiv' },
]
export const calendarRange = { locale: 'en-US', defaultValue: '2026-09-15', min: '2026-09-07', max: '2026-10-30' }
export const inviteCode = 'COURSE-2026'
export const enrollment = {
  label: 'Course enrollment',
  description: 'Students per month; December was not recorded for evening courses.',
  categories: ['September', 'October', 'November', 'December', 'January', 'February'],
  series: [
    { name: 'Day courses', values: [320, 342, 338, 351, 298, 365] },
    { name: 'Evening courses', values: [120, 148, 163, null, 140, 171] },
    { name: 'Online courses', values: [210, 236, 262, 281, 305, 330] },
  ],
}
export const revenue: typeof enrollment = {
  label: 'Balance by quarter',
  description: 'Thousands of hryvnias.',
  categories: ['Q1', 'Q2', 'Q3', 'Q4'],
  series: [
    { name: 'Tuition', values: [420, 380, 120, 510] },
    { name: 'Grants', values: [90, 140, 60, 75] },
    { name: 'Operating result', values: [60, -35, -110, 95] },
  ],
}
export const workload: { label: string; description: string; items: DonutChartItem[] } = {
  label: 'Teaching load',
  description: 'Hours in the autumn semester.',
  items: [{ label: 'Lectures', value: 64 }, { label: 'Seminars', value: 48 }, { label: 'Labs', value: 32 }, { label: 'Consultations', value: 16 }],
}
