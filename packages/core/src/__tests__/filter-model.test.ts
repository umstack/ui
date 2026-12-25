import { describe, expect, it } from 'vitest'
import {
  addFilterGroup,
  addFilterRule,
  countFilterRules,
  createFilterGroup,
  createFilterRule,
  defaultOperatorsForFieldType,
  evaluateFilterGroup,
  formatFilterSummary,
  operatorValueCount,
  parseFilterGroup,
  removeFilterNode,
  serializeFilterGroup,
  updateFilterCombinator,
  updateFilterRule,
  validateFilterGroup,
} from '../filter-model.js'
import type { FilterFieldDefinition, FilterGroup } from '../filter-model.js'

const fields: FilterFieldDefinition[] = [
  { name: 'title', label: 'Course title', type: 'text' },
  { name: 'credits', label: 'Credits', type: 'number' },
  { name: 'startsOn', label: 'Start date', type: 'date' },
  { name: 'active', label: 'Active', type: 'boolean' },
  {
    name: 'status',
    label: 'Status',
    type: 'select',
    options: [
      { value: 'draft', label: 'Draft' },
      { value: 'open', label: 'Open' },
      { value: 'archived', label: 'Archived' },
    ],
  },
]

describe('filter-model', () => {
  it('derives default operators and value counts per field type', () => {
    expect(defaultOperatorsForFieldType('text')).toContain('contains')
    expect(defaultOperatorsForFieldType('number')).toContain('between')
    expect(defaultOperatorsForFieldType('boolean')).toEqual(['equals', 'notEquals'])
    expect(operatorValueCount('isEmpty')).toBe(0)
    expect(operatorValueCount('isNotEmpty')).toBe(0)
    expect(operatorValueCount('equals')).toBe(1)
    expect(operatorValueCount('between')).toBe(2)
  })

  it('builds, mutates, nests, and removes rules immutably while respecting maxDepth', () => {
    const empty = createFilterGroup('and', [], 'root')
    expect(countFilterRules(empty)).toBe(0)

    const added = addFilterRule(empty, 'root', fields, 'title')
    expect(added.ruleId).toBeTruthy()
    expect(countFilterRules(added.group)).toBe(1)
    expect(countFilterRules(empty)).toBe(0)

    const nested = addFilterGroup(added.group, 'root', fields, 2)
    expect(nested.nestedGroupId).toBeTruthy()
    expect(countFilterRules(nested.group)).toBe(2)

    // maxDepth = 2 forbids adding a third level inside the nested group.
    const blocked = addFilterGroup(nested.group, nested.nestedGroupId!, fields, 2)
    expect(blocked.nestedGroupId).toBeUndefined()
    expect(blocked.group).toBe(nested.group)

    const switched = updateFilterCombinator(nested.group, 'root', 'or')
    expect(switched.combinator).toBe('or')

    const removed = removeFilterNode(switched, nested.nestedGroupId!)
    expect(countFilterRules(removed)).toBe(1)
    // Root itself is never removed.
    expect(removeFilterNode(removed, 'root')).toBe(removed)
  })

  it('reconciles operator and value slots when changing field or operator', () => {
    const rule = createFilterRule(fields, 'title', 'r1')
    let group = createFilterGroup('and', [{ ...rule, operator: 'contains', value: 'Алгебра' }], 'root')

    // Switching text -> number replaces incompatible `contains` with `equals` and clears value.
    group = updateFilterRule(group, 'r1', { field: 'credits' }, fields)
    const afterField = group.items[0]!
    expect(afterField.kind).toBe('rule')
    if (afterField.kind === 'rule') {
      expect(afterField.operator).toBe('equals')
      expect(afterField.value).toBe('')
    }

    // Switching to `between` adds valueTo; switching to `isEmpty` clears both.
    group = updateFilterRule(group, 'r1', { operator: 'between', value: '2', valueTo: '6' }, fields)
    expect(group.items[0]).toMatchObject({ operator: 'between', value: '2', valueTo: '6' })

    group = updateFilterRule(group, 'r1', { operator: 'isEmpty' }, fields)
    expect(group.items[0]).toMatchObject({ operator: 'isEmpty', value: undefined, valueTo: undefined })
  })

  it('validates fields, operators, numbers, month-end ISO dates, and inverted ranges', () => {
    const group: FilterGroup = createFilterGroup('and', [
      { id: 'r1', kind: 'rule', field: 'missing', operator: 'equals', value: 'x' },
      { id: 'r2', kind: 'rule', field: 'credits', operator: 'contains', value: '3' },
      { id: 'r3', kind: 'rule', field: 'credits', operator: 'gt', value: 'abc' },
      { id: 'r4', kind: 'rule', field: 'credits', operator: 'between', value: '10', valueTo: '5' },
      { id: 'r5', kind: 'rule', field: 'startsOn', operator: 'equals', value: '2026-02-29' }, // 2026 is not leap
      { id: 'r6', kind: 'rule', field: 'startsOn', operator: 'equals', value: '2024-02-29' }, // 2024 is leap
      { id: 'r7', kind: 'rule', field: 'startsOn', operator: 'between', value: '2026-05-31', valueTo: '2026-05-01' },
      { id: 'r8', kind: 'rule', field: 'title', operator: 'contains', value: '   ' },
      { id: 'r9', kind: 'rule', field: 'title', operator: 'isEmpty' },
    ], 'root')

    const issues = validateFilterGroup(group, fields)
    expect(issues).toEqual([
      { nodeId: 'r1', code: 'unknown-field' },
      { nodeId: 'r2', code: 'invalid-operator' },
      { nodeId: 'r3', code: 'invalid-number' },
      { nodeId: 'r4', code: 'invalid-range' },
      { nodeId: 'r5', code: 'invalid-date' },
      { nodeId: 'r7', code: 'invalid-range' },
      { nodeId: 'r8', code: 'missing-value' },
    ])
  })

  it('serializes and safely parses JSON, rejecting malformed or unknown operators', () => {
    const original = createFilterGroup('or', [
      { id: 'r1', kind: 'rule', field: 'status', operator: 'in', value: 'open,draft' },
    ], 'root')
    const json = serializeFilterGroup(original)
    expect(parseFilterGroup(json)).toEqual(original)
    expect(parseFilterGroup('')).toBeUndefined()
    expect(parseFilterGroup('{not json')).toBeUndefined()
    expect(parseFilterGroup(JSON.stringify({ kind: 'group', combinator: 'xor', items: [] }))).toBeUndefined()
    expect(parseFilterGroup(JSON.stringify({
      kind: 'group',
      combinator: 'and',
      items: [{ kind: 'rule', field: 'title', operator: 'dropTable' }],
    }))).toBeUndefined()
  })

  it('evaluates nested AND/OR filters with Ukrainian apostrophe/ґ folding, numbers, dates, booleans, and select', () => {
    const records = [
      { title: "Комп'ютерна графіка", credits: 4, startsOn: '2026-09-01', active: true, status: 'open' },
      { title: 'Ґрунтовна алгебра', credits: 6, startsOn: '2026-10-15', active: false, status: 'draft' },
      { title: '', credits: 2, startsOn: '2026-01-31', active: true, status: 'archived' },
    ]

    // Empty group matches all records.
    const empty = createFilterGroup('and', [], 'empty')
    expect(records.filter(r => evaluateFilterGroup(empty, r, fields))).toHaveLength(3)

    // Ukrainian apostrophe variants and г/ґ folding.
    const ukGroup = createFilterGroup('or', [
      { id: 'r1', kind: 'rule', field: 'title', operator: 'contains', value: 'комп’ютерна' },
      { id: 'r2', kind: 'rule', field: 'title', operator: 'startsWith', value: 'грунтовна' },
    ], 'root')
    expect(records.filter(r => evaluateFilterGroup(ukGroup, r, fields, { locale: 'uk' }))).toHaveLength(2)

    // Nested AND + OR + between + in + isEmpty.
    const nested = createFilterGroup('and', [
      { id: 'r1', kind: 'rule', field: 'credits', operator: 'between', value: '3', valueTo: '6' },
      createFilterGroup('or', [
        { id: 'r2', kind: 'rule', field: 'active', operator: 'equals', value: 'true' },
        { id: 'r3', kind: 'rule', field: 'status', operator: 'in', value: 'draft,archived' },
      ], 'nested'),
      { id: 'r4', kind: 'rule', field: 'startsOn', operator: 'gte', value: '2026-09-01' },
    ], 'root')
    expect(records.filter(r => evaluateFilterGroup(nested, r, fields))).toHaveLength(2)

    const emptyTitle = createFilterGroup('and', [
      { id: 'r1', kind: 'rule', field: 'title', operator: 'isEmpty' },
    ], 'root')
    expect(records.filter(r => evaluateFilterGroup(emptyTitle, r, fields)).map(r => r.status)).toEqual(['archived'])
  })

  it('formats a readable summary for nested groups', () => {
    const group = createFilterGroup('and', [
      { id: 'r1', kind: 'rule', field: 'status', operator: 'equals', value: 'open' },
      createFilterGroup('or', [
        { id: 'r2', kind: 'rule', field: 'credits', operator: 'between', value: '3', valueTo: '6' },
        { id: 'r3', kind: 'rule', field: 'title', operator: 'isNotEmpty' },
      ], 'g2'),
    ], 'root')
    expect(formatFilterSummary(group, fields)).toBe('Status is Open AND (Credits between 3 – 6 OR Course title is not empty)')
  })
})
