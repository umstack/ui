import { describe, expect, it, vi } from 'vitest'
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
import type { FilterFieldDefinition, FilterGroup, FilterNode, FilterRule } from '../filter-model.js'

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
      { id: 'r1', kind: 'rule', field: 'status', operator: 'in', values: ['open', 'draft'] },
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
        { id: 'r3', kind: 'rule', field: 'status', operator: 'in', values: ['draft', 'archived'] },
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

let ruleNumber = 0
const rule = (field: string, operator: FilterRule['operator'], rest: Partial<FilterRule> = {}): FilterRule =>
  ({ id: `t${++ruleNumber}`, kind: 'rule', field, operator, ...rest })
const keeps = (group: FilterGroup, record: Record<string, unknown>, options = {}) => evaluateFilterGroup(group, record, fields, options)
const and = (...items: FilterNode[]) => createFilterGroup('and', items)
const or = (...items: FilterNode[]) => createFilterGroup('or', items)

describe('filter-model: rules that cannot be applied', () => {
  const algebra = { title: 'Algebra', credits: 4, startsOn: '2026-09-01', active: true, status: 'open' }

  it.each([
    ['no text yet', rule('title', 'equals', { value: '' })],
    ['only spaces', rule('title', 'contains', { value: '  ' })],
    ['no number yet', rule('credits', 'gt', { value: '' })],
    ['not a number', rule('credits', 'equals', { value: 'four' })],
    ['half of a range', rule('credits', 'between', { value: '9', valueTo: '' })],
    ['a reversed range', rule('credits', 'between', { value: '9', valueTo: '1' })],
    ['a day that does not exist', rule('startsOn', 'gte', { value: '2026-02-30' })],
    ['nothing ticked', rule('status', 'in', { values: [] })],
    ['an unknown field', rule('teacher', 'equals', { value: 'Olena' })],
    ['an operator of another type', rule('credits', 'contains', { value: '9' })],
  ])('skips a rule with %s in both kinds of group', (_name, unfinished) => {
    expect(keeps(and(unfinished), algebra)).toBe(true)
    expect(keeps(and(unfinished, rule('credits', 'equals', { value: '4' })), algebra)).toBe(true)
    // Skipping must not make "any of" true for every record.
    expect(keeps(or(unfinished, rule('credits', 'equals', { value: '5' })), algebra)).toBe(false)
    expect(keeps(or(unfinished, rule('credits', 'equals', { value: '4' })), algebra)).toBe(true)
  })

  it('skips a nested group with nothing to apply', () => {
    const wrong = rule('credits', 'equals', { value: '5' })
    expect(keeps(or(wrong, and()), algebra)).toBe(false)
    expect(keeps(or(wrong, and(or(), rule('title', 'contains', { value: '' }))), algebra)).toBe(false)
    expect(keeps(and(rule('credits', 'equals', { value: '4' }), or()), algebra)).toBe(true)
    expect(keeps(or(or(), and()), algebra)).toBe(true)
  })

  it('leaves the same rules out of the summary', () => {
    const group = and(rule('title', 'contains', { value: '' }), rule('status', 'in', { values: ['open', 'draft'] }), or(), rule('active', 'equals', { value: 'true' }))
    expect(formatFilterSummary(group, fields)).toBe('Status in Open, Draft AND Active is Yes')
    expect(formatFilterSummary(group, fields, { and: 'І', booleanTrue: 'Так' })).toBe('Status in Open, Draft І Active is Так')
  })
})

describe('filter-model: record values', () => {
  it('treats a record without a value the same way for every type', () => {
    for (const blank of [undefined, null, '', '  ']) {
      const record = { title: blank, credits: blank, startsOn: blank, active: blank, status: blank }
      const cases: [string, string][] = [['title', 'x'], ['credits', '4'], ['startsOn', '2026-09-01'], ['active', 'true'], ['status', 'open']]
      for (const [field, value] of cases) {
        expect(keeps(and(rule(field, 'equals', { value })), record), `${field} equals`).toBe(false)
        expect(keeps(and(rule(field, 'notEquals', { value })), record), `${field} notEquals`).toBe(true)
      }
      expect(keeps(and(rule('title', 'notContains', { value: 'x' })), record)).toBe(true)
      expect(keeps(and(rule('credits', 'lt', { value: '4' })), record)).toBe(false)
      expect(keeps(and(rule('startsOn', 'lt', { value: '2026-09-01' })), record)).toBe(false)
      expect(keeps(and(rule('status', 'in', { values: ['open'] })), record)).toBe(false)
    }
  })

  it('compares a Date by its calendar day on the wall clock, not by its UTC day', () => {
    const onDay = (value: string) => and(rule('startsOn', 'equals', { value }))
    expect(keeps(onDay('2026-09-01'), { startsOn: new Date(2026, 8, 1, 0, 0) })).toBe(true)
    expect(keeps(onDay('2026-09-01'), { startsOn: new Date(2026, 8, 1, 23, 59) })).toBe(true)
    // 1 September, 00:00 in Kyiv. A server in another zone names the zone it means.
    const kyivMidnight = '2026-08-31T21:00:00Z'
    for (const startsOn of [new Date(kyivMidnight), kyivMidnight, '2026-09-01T00:00:00+03:00', '2026-09-01T00:00:00+0300']) {
      expect(keeps(onDay('2026-09-01'), { startsOn }, { timeZone: 'Europe/Kyiv' }), String(startsOn)).toBe(true)
      expect(keeps(onDay('2026-08-31'), { startsOn }, { timeZone: 'UTC' }), String(startsOn)).toBe(true)
    }
    // Text without a zone already names its day.
    expect(keeps(onDay('2026-09-01'), { startsOn: '2026-09-01T23:30:00' }, { timeZone: 'Asia/Tokyo' })).toBe(true)
    // A broken date is no date.
    expect(keeps(onDay('2026-09-01'), { startsOn: new Date(NaN) })).toBe(false)
    expect(keeps(and(rule('startsOn', 'gt', { value: '2026-09-01' })), { startsOn: 'soon' })).toBe(false)
  })

  it('keeps option values with a comma or spaces whole', () => {
    const group = and(rule('status', 'in', { values: ['Kyiv, Ukraine', ' open'] }))
    expect(keeps(group, { status: 'Kyiv, Ukraine' })).toBe(true)
    expect(keeps(group, { status: 'Kyiv' })).toBe(false)
    expect(keeps(group, { status: ' open' })).toBe(true)
    expect(parseFilterGroup(serializeFilterGroup(group))).toEqual(group)
  })

  it('moves the choice between one value and a list when the operator changes', () => {
    let group = createFilterGroup('and', [rule('status', 'equals', { id: 's', value: 'open' })])
    group = updateFilterRule(group, 's', { operator: 'in' }, fields)
    expect(group.items[0]).toEqual({ id: 's', kind: 'rule', field: 'status', operator: 'in', values: ['open'] })
    group = updateFilterRule(group, 's', { values: ['draft', 'open'] }, fields)
    group = updateFilterRule(group, 's', { operator: 'notEquals' }, fields)
    expect(group.items[0]).toEqual({ id: 's', kind: 'rule', field: 'status', operator: 'notEquals', value: 'draft' })
  })
})

describe('filter-model: saved filters', () => {
  const good = rule('title', 'contains', { id: 'a', value: 'x' })

  it('refuses a filter with an unreadable part, unless the caller takes the skipped parts', () => {
    const broken = [{ kind: 'rule', field: 'title', operator: 'dropTable' }, { kind: 'group', combinator: 'xor', items: [] }, null]
    const json = JSON.stringify({ id: 'root', kind: 'group', combinator: 'and', items: [good, ...broken] })
    expect(parseFilterGroup(json)).toBeUndefined()
    const onSkip = vi.fn()
    expect(parseFilterGroup(json, { onSkip })).toEqual({ id: 'root', kind: 'group', combinator: 'and', items: [good] })
    expect(onSkip.mock.calls.map(([part]) => part)).toEqual(broken)
    // Without a readable root there is no filter to return.
    expect(parseFilterGroup('{"kind":"group"}', { onSkip })).toBeUndefined()
  })

  it('reads numbers and booleans that another program saved as JSON values, and refuses other shapes', () => {
    const read = (part: object) => parseFilterGroup(JSON.stringify({ id: 'g', kind: 'group', combinator: 'and', items: [{ id: 'r', kind: 'rule', ...part }] }))?.items[0]
    expect(read({ field: 'credits', operator: 'between', value: 2, valueTo: 5 })).toMatchObject({ value: '2', valueTo: '5' })
    expect(read({ field: 'active', operator: 'equals', value: false })).toMatchObject({ value: 'false' })
    expect(read({ field: 'title', operator: 'equals', value: { $ne: '' } })).toBeUndefined()
    expect(read({ field: 'status', operator: 'in', values: 'open' })).toBeUndefined()
  })

  it('can read back every filter that the builder can make', () => {
    let group = createFilterGroup('and', [])
    let target = group.id
    for (let depth = 0; depth < 50; depth++) {
      const next = addFilterGroup(group, target, fields, 100)
      if (!next.nestedGroupId) break
      group = next.group
      target = next.nestedGroupId
    }
    expect(countFilterRules(group)).toBe(11)
    expect(parseFilterGroup(serializeFilterGroup(group))).toEqual(group)
    const deeper = createFilterGroup('and', [group], 'too-deep')
    expect(parseFilterGroup(serializeFilterGroup(deeper))).toBeUndefined()
  })

  it('looks up free ids in linear time for a long filter without ids', () => {
    const has = vi.spyOn(Set.prototype, 'has')
    try {
      const json = JSON.stringify({ kind: 'group', combinator: 'or', items: Array.from({ length: 2000 }, () => ({ ...good, id: undefined })) })
      expect(parseFilterGroup(json)!.items.at(-1)!.id).toBe('rule-2000')
      expect(has.mock.calls.length).toBeLessThan(10_000)
    } finally {
      has.mockRestore()
    }
  })

  it('gives new nodes ids that are free in this filter and equal on the server and in the browser', () => {
    const build = () => {
      const saved = parseFilterGroup(JSON.stringify({ id: 'root', kind: 'group', combinator: 'and', items: [{ ...good, id: 'rule-1' }, { ...good, id: 'rule-1' }, { ...good, id: undefined }] }))!
      const { group } = addFilterRule(saved, 'root', fields)
      return addFilterGroup(group, 'root', fields).group
    }
    const ids = (node: FilterNode): string[] => [node.id, ...(node.kind === 'group' ? node.items.flatMap(ids) : [])]
    const first = ids(build())
    expect(new Set(first).size).toBe(first.length)
    expect(ids(build())).toEqual(first)
    const composed = () => createFilterGroup('or', [createFilterRule(fields, 'title'), createFilterRule(fields, 'credits'), createFilterGroup('and', [createFilterRule(fields)])])
    expect(new Set(ids(composed())).size).toBe(5)
    expect(ids(composed())).toEqual(ids(composed()))
  })
})
