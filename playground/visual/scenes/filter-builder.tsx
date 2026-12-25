import { FilterBuilder, createFilterGroup } from '@umstack/react'
import type { FilterFieldDefinition } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const fields: FilterFieldDefinition[] = [
  { name: 'title', label: 'Course title', type: 'text' },
  { name: 'credits', label: 'Credits', type: 'number' },
  { name: 'status', label: 'Status', type: 'select', options: [{ value: 'open', label: 'Open' }, { value: 'draft', label: 'Draft' }] },
]
const initial = createFilterGroup('and', [
  { id: 'r1', kind: 'rule', field: 'status', operator: 'equals', value: 'open' },
  { id: 'r2', kind: 'rule', field: 'credits', operator: 'gte', value: '3' },
], 'root')

const fieldsJson = JSON.stringify(fields).replaceAll("'", '&#39;')
const initialJson = JSON.stringify(initial).replaceAll("'", '&#39;')

export default {
  react: () => (
    <Pair>
      <FilterBuilder label="Course filters" fields={fields} defaultValue={initial} />
      <FilterBuilder label="Empty" fields={fields} description="Add a condition to filter courses." required />
      <FilterBuilder label="Read only" fields={fields} defaultValue={initial} readOnly />
    </Pair>
  ),
  web: pair(
    `<um-filter-builder label="Course filters" fields='${fieldsJson}' default-value='${initialJson}'></um-filter-builder>`,
    `<um-filter-builder label="Empty" fields='${fieldsJson}' description="Add a condition to filter courses." required></um-filter-builder>`,
    `<um-filter-builder label="Read only" fields='${fieldsJson}' default-value='${initialJson}' readonly></um-filter-builder>`,
  ),
} satisfies Scene
