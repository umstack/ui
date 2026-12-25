import { foldSearchText } from './search-text.js'

/** How sibling rules and nested groups combine. */
export type FilterCombinator = 'and' | 'or'

/** Value shape of a filterable field. */
export type FilterFieldType = 'text' | 'number' | 'date' | 'boolean' | 'select'

/** Comparison operators supported by the shared filter model. */
export type FilterOperator =
  | 'equals'
  | 'notEquals'
  | 'contains'
  | 'notContains'
  | 'startsWith'
  | 'endsWith'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'between'
  | 'in'
  | 'isEmpty'
  | 'isNotEmpty'

export interface FilterFieldOption {
  value: string
  label: string
}

export interface FilterFieldDefinition {
  name: string
  label: string
  type: FilterFieldType
  /** Restrict or reorder operators for this field. Defaults to the operators for `type`. */
  operators?: readonly FilterOperator[]
  /** Choices for `select` fields. */
  options?: readonly FilterFieldOption[]
  placeholder?: string
}

export interface FilterRule {
  id: string
  kind: 'rule'
  field: string
  operator: FilterOperator
  value?: string
  /** Upper bound used when `operator` is `between`. */
  valueTo?: string
}

export interface FilterGroup {
  id: string
  kind: 'group'
  combinator: FilterCombinator
  items: FilterNode[]
}

export type FilterNode = FilterRule | FilterGroup

export interface FilterValidationIssue {
  nodeId: string
  code: 'unknown-field' | 'invalid-operator' | 'missing-value' | 'invalid-number' | 'invalid-date' | 'invalid-range'
}

export interface FilterSummaryLabels {
  and: string
  or: string
  operators: Readonly<Record<FilterOperator, string>>
}

const textOperators: readonly FilterOperator[] = [
  'contains', 'notContains', 'equals', 'notEquals', 'startsWith', 'endsWith', 'isEmpty', 'isNotEmpty',
]
const numberOperators: readonly FilterOperator[] = [
  'equals', 'notEquals', 'gt', 'gte', 'lt', 'lte', 'between', 'isEmpty', 'isNotEmpty',
]
const dateOperators: readonly FilterOperator[] = [
  'equals', 'notEquals', 'gt', 'gte', 'lt', 'lte', 'between', 'isEmpty', 'isNotEmpty',
]
const booleanOperators: readonly FilterOperator[] = ['equals', 'notEquals']
const selectOperators: readonly FilterOperator[] = ['equals', 'notEquals', 'in', 'isEmpty', 'isNotEmpty']

const operatorsByType: Readonly<Record<FilterFieldType, readonly FilterOperator[]>> = {
  text: textOperators,
  number: numberOperators,
  date: dateOperators,
  boolean: booleanOperators,
  select: selectOperators,
}

const allOperators: ReadonlySet<FilterOperator> = new Set([
  'equals', 'notEquals', 'contains', 'notContains', 'startsWith', 'endsWith',
  'gt', 'gte', 'lt', 'lte', 'between', 'in', 'isEmpty', 'isNotEmpty',
])

const defaultSummaryOperators: Readonly<Record<FilterOperator, string>> = {
  equals: 'is',
  notEquals: 'is not',
  contains: 'contains',
  notContains: 'does not contain',
  startsWith: 'starts with',
  endsWith: 'ends with',
  gt: '>',
  gte: '>=',
  lt: '<',
  lte: '<=',
  between: 'between',
  in: 'in',
  isEmpty: 'is empty',
  isNotEmpty: 'is not empty',
}

let sequence = 0
function nextId(prefix: 'grp' | 'rule'): string {
  sequence += 1
  return `${prefix}-${sequence}`
}

/** Default operator list for a field type. */
export function defaultOperatorsForFieldType(type: FilterFieldType): readonly FilterOperator[] {
  return operatorsByType[type]
}

/** Operators allowed for a specific field definition. */
export function operatorsForField(field: FilterFieldDefinition | undefined): readonly FilterOperator[] {
  if (!field) return textOperators
  return field.operators?.length ? field.operators : operatorsByType[field.type]
}

/** Number of value inputs required by an operator (`0`, `1`, or `2`). */
export function operatorValueCount(operator: FilterOperator): 0 | 1 | 2 {
  if (operator === 'isEmpty' || operator === 'isNotEmpty') return 0
  if (operator === 'between') return 2
  return 1
}

/** Creates a new filter rule using the named field (or the first available field). */
export function createFilterRule(fields: readonly FilterFieldDefinition[], fieldName?: string, id?: string): FilterRule {
  const field = (fieldName ? fields.find(item => item.name === fieldName) : undefined) ?? fields[0]
  const operator = operatorsForField(field)[0] ?? 'equals'
  const initialValue = field?.type === 'boolean' ? 'true' : field?.type === 'select' ? (field.options?.[0]?.value ?? '') : ''
  return {
    id: id ?? nextId('rule'),
    kind: 'rule',
    field: field?.name ?? fieldName ?? '',
    operator,
    value: operatorValueCount(operator) > 0 ? initialValue : undefined,
    valueTo: operatorValueCount(operator) === 2 ? '' : undefined,
  }
}

/** Creates a filter group with the given combinator and optional items. */
export function createFilterGroup(
  combinator: FilterCombinator = 'and',
  items: readonly FilterNode[] = [],
  id?: string,
): FilterGroup {
  return {
    id: id ?? nextId('grp'),
    kind: 'group',
    combinator,
    items: items.map(cloneFilterNode),
  }
}

/** Deeply clones a filter node so callers never share mutable references. */
export function cloneFilterNode(node: FilterNode): FilterNode {
  if (node.kind === 'rule') return { ...node }
  return {
    id: node.id,
    kind: 'group',
    combinator: node.combinator,
    items: node.items.map(cloneFilterNode),
  }
}

function mapGroup(group: FilterGroup, targetId: string, transform: (current: FilterGroup, depth: number) => FilterGroup, depth = 0): FilterGroup {
  if (group.id === targetId) return transform(group, depth)
  let changed = false
  const items = group.items.map(item => {
    if (item.kind !== 'group') return item
    const next = mapGroup(item, targetId, transform, depth + 1)
    if (next !== item) changed = true
    return next
  })
  return changed ? { ...group, items } : group
}

/** Appends a new rule to the target group. Returns `{ group, ruleId }`. */
export function addFilterRule(
  root: FilterGroup,
  groupId: string,
  fields: readonly FilterFieldDefinition[],
  fieldName?: string,
): { group: FilterGroup; ruleId: string | undefined } {
  let created: string | undefined
  const group = mapGroup(root, groupId, current => {
    const rule = createFilterRule(fields, fieldName)
    created = rule.id
    return { ...current, items: [...current.items, rule] }
  })
  return { group, ruleId: created }
}

/** Appends a nested group (containing one initial rule when fields exist) if `depth < maxDepth`. */
export function addFilterGroup(
  root: FilterGroup,
  groupId: string,
  fields: readonly FilterFieldDefinition[],
  maxDepth = 3,
): { group: FilterGroup; nestedGroupId: string | undefined; ruleId: string | undefined } {
  let nestedGroupId: string | undefined
  let ruleId: string | undefined
  const group = mapGroup(root, groupId, (current, depth) => {
    if (depth + 1 >= maxDepth) return current
    const initialRule = fields.length ? createFilterRule(fields) : undefined
    const nested = createFilterGroup(current.combinator === 'and' ? 'or' : 'and', initialRule ? [initialRule] : [])
    nestedGroupId = nested.id
    ruleId = initialRule?.id
    return { ...current, items: [...current.items, nested] }
  })
  return { group, nestedGroupId, ruleId }
}

export interface FilterRulePatch {
  field?: string
  operator?: FilterOperator
  value?: string
  valueTo?: string
}

/** Updates one rule by id, reconciling its operator and value slots if the field or operator changes. */
export function updateFilterRule(
  root: FilterGroup,
  ruleId: string,
  patch: FilterRulePatch,
  fields: readonly FilterFieldDefinition[],
): FilterGroup {
  const fieldMap = new Map(fields.map(item => [item.name, item]))
  const visit = (group: FilterGroup): FilterGroup => {
    let changed = false
    const items = group.items.map(node => {
      if (node.kind === 'group') {
        const next = visit(node)
        if (next !== node) changed = true
        return next
      }
      if (node.id !== ruleId) return node
      changed = true
      const fieldChanged = patch.field !== undefined && patch.field !== node.field
      const nextFieldName = patch.field ?? node.field
      const nextField = fieldMap.get(nextFieldName)
      const allowed = operatorsForField(nextField)
      let nextOperator = patch.operator ?? node.operator
      if (!allowed.includes(nextOperator)) nextOperator = allowed[0] ?? 'equals'
      const slots = operatorValueCount(nextOperator)
      let nextValue = patch.value !== undefined ? patch.value : node.value
      let nextValueTo = patch.valueTo !== undefined ? patch.valueTo : node.valueTo

      if (fieldChanged && patch.value === undefined) {
        nextValue = nextField?.type === 'boolean'
          ? 'true'
          : nextField?.type === 'select'
            ? (nextField.options?.[0]?.value ?? '')
            : ''
        nextValueTo = ''
      }
      if (slots === 0) {
        nextValue = undefined
        nextValueTo = undefined
      } else if (slots === 1) {
        nextValue = nextValue ?? ''
        nextValueTo = undefined
      } else {
        nextValue = nextValue ?? ''
        nextValueTo = nextValueTo ?? ''
      }
      return {
        ...node,
        field: nextFieldName,
        operator: nextOperator,
        value: nextValue,
        valueTo: nextValueTo,
      }
    })
    return changed ? { ...group, items } : group
  }
  return visit(root)
}

/** Changes the combinator (`and` / `or`) of a target group. */
export function updateFilterCombinator(root: FilterGroup, groupId: string, combinator: FilterCombinator): FilterGroup {
  return mapGroup(root, groupId, current => (current.combinator === combinator ? current : { ...current, combinator }))
}

/** Removes a rule or nested group by id. Never removes the root group itself. */
export function removeFilterNode(root: FilterGroup, nodeId: string): FilterGroup {
  if (root.id === nodeId) return root
  const visit = (group: FilterGroup): FilterGroup => {
    let changed = false
    const items: FilterNode[] = []
    for (const node of group.items) {
      if (node.id === nodeId) {
        changed = true
        continue
      }
      if (node.kind === 'group') {
        const next = visit(node)
        if (next !== node) changed = true
        items.push(next)
      } else {
        items.push(node)
      }
    }
    return changed ? { ...group, items } : group
  }
  return visit(root)
}

/** Counts every leaf rule across a group and its nested groups. */
export function countFilterRules(group: FilterGroup): number {
  let count = 0
  for (const node of group.items) {
    count += node.kind === 'rule' ? 1 : countFilterRules(node)
  }
  return count
}

const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/

function isValidIsoDate(value: string): boolean {
  if (!isoDatePattern.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year!, month! - 1, day!))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month! - 1 && date.getUTCDate() === day
}

function isValidNumber(value: string): boolean {
  if (!value.trim()) return false
  return Number.isFinite(Number(value))
}

/** Validates every rule in a filter group against the provided field definitions. */
export function validateFilterGroup(group: FilterGroup, fields: readonly FilterFieldDefinition[]): FilterValidationIssue[] {
  const fieldMap = new Map(fields.map(item => [item.name, item]))
  const issues: FilterValidationIssue[] = []
  const visit = (current: FilterGroup) => {
    for (const node of current.items) {
      if (node.kind === 'group') {
        visit(node)
        continue
      }
      const field = fieldMap.get(node.field)
      if (!field) {
        issues.push({ nodeId: node.id, code: 'unknown-field' })
        continue
      }
      const allowed = operatorsForField(field)
      if (!allowed.includes(node.operator)) {
        issues.push({ nodeId: node.id, code: 'invalid-operator' })
        continue
      }
      const slots = operatorValueCount(node.operator)
      if (slots === 0) continue
      const first = (node.value ?? '').trim()
      if (!first) {
        issues.push({ nodeId: node.id, code: 'missing-value' })
        continue
      }
      if (field.type === 'number' && !isValidNumber(first)) {
        issues.push({ nodeId: node.id, code: 'invalid-number' })
        continue
      }
      if (field.type === 'date' && !isValidIsoDate(first)) {
        issues.push({ nodeId: node.id, code: 'invalid-date' })
        continue
      }
      if (slots === 2) {
        const second = (node.valueTo ?? '').trim()
        if (!second) {
          issues.push({ nodeId: node.id, code: 'missing-value' })
          continue
        }
        if (field.type === 'number') {
          if (!isValidNumber(second)) {
            issues.push({ nodeId: node.id, code: 'invalid-number' })
            continue
          }
          if (Number(first) > Number(second)) issues.push({ nodeId: node.id, code: 'invalid-range' })
        } else if (field.type === 'date') {
          if (!isValidIsoDate(second)) {
            issues.push({ nodeId: node.id, code: 'invalid-date' })
            continue
          }
          if (first > second) issues.push({ nodeId: node.id, code: 'invalid-range' })
        }
      }
    }
  }
  visit(group)
  return issues
}

/** Serializes a filter group into a compact JSON string suitable for hidden form inputs or URLs. */
export function serializeFilterGroup(group: FilterGroup): string {
  return JSON.stringify(group)
}

function parseNode(raw: unknown, depth: number): FilterNode | undefined {
  if (!raw || typeof raw !== 'object' || depth > 12) return undefined
  const record = raw as Record<string, unknown>
  if (record.kind === 'rule') {
    if (typeof record.field !== 'string' || typeof record.operator !== 'string' || !allOperators.has(record.operator as FilterOperator)) {
      return undefined
    }
    return {
      id: typeof record.id === 'string' && record.id ? record.id : nextId('rule'),
      kind: 'rule',
      field: record.field,
      operator: record.operator as FilterOperator,
      value: typeof record.value === 'string' ? record.value : undefined,
      valueTo: typeof record.valueTo === 'string' ? record.valueTo : undefined,
    }
  }
  if (record.kind === 'group') {
    if (record.combinator !== 'and' && record.combinator !== 'or') return undefined
    if (!Array.isArray(record.items)) return undefined
    const items: FilterNode[] = []
    for (const child of record.items) {
      const parsed = parseNode(child, depth + 1)
      if (!parsed) return undefined
      items.push(parsed)
    }
    return {
      id: typeof record.id === 'string' && record.id ? record.id : nextId('grp'),
      kind: 'group',
      combinator: record.combinator,
      items,
    }
  }
  return undefined
}

/** Safely parses a JSON string into a `FilterGroup`, returning `undefined` for malformed input. */
export function parseFilterGroup(input: string): FilterGroup | undefined {
  if (!input.trim()) return undefined
  try {
    const parsed = JSON.parse(input) as unknown
    const node = parseNode(parsed, 0)
    return node?.kind === 'group' ? node : undefined
  } catch {
    return undefined
  }
}

function toBoolean(raw: unknown): boolean | undefined {
  if (typeof raw === 'boolean') return raw
  if (typeof raw === 'string') {
    const folded = raw.trim().toLowerCase()
    if (folded === 'true' || folded === '1' || folded === 'yes') return true
    if (folded === 'false' || folded === '0' || folded === 'no') return false
  }
  return undefined
}

function isBlank(raw: unknown): boolean {
  if (raw === null || raw === undefined) return true
  if (typeof raw === 'string') return raw.trim() === ''
  if (Array.isArray(raw)) return raw.length === 0
  return false
}

function evaluateRule(
  rule: FilterRule,
  raw: unknown,
  field: FilterFieldDefinition | undefined,
  locale?: string,
): boolean {
  if (rule.operator === 'isEmpty') return isBlank(raw)
  if (rule.operator === 'isNotEmpty') return !isBlank(raw)

  const expected = rule.value ?? ''
  const type = field?.type ?? 'text'

  if (type === 'boolean') {
    const actualBool = toBoolean(raw)
    const targetBool = toBoolean(expected)
    if (actualBool === undefined || targetBool === undefined) return false
    return rule.operator === 'equals' ? actualBool === targetBool : actualBool !== targetBool
  }

  if (type === 'number') {
    const actualNum = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() ? Number(raw) : NaN
    const targetNum = Number(expected)
    if (!Number.isFinite(actualNum) || !Number.isFinite(targetNum)) return false
    switch (rule.operator) {
      case 'equals': return actualNum === targetNum
      case 'notEquals': return actualNum !== targetNum
      case 'gt': return actualNum > targetNum
      case 'gte': return actualNum >= targetNum
      case 'lt': return actualNum < targetNum
      case 'lte': return actualNum <= targetNum
      case 'between': {
        const upper = Number(rule.valueTo ?? '')
        if (!Number.isFinite(upper)) return false
        return actualNum >= targetNum && actualNum <= upper
      }
      default: return false
    }
  }

  if (type === 'date') {
    const actualDate = raw instanceof Date
      ? raw.toISOString().slice(0, 10)
      : typeof raw === 'string'
        ? raw.trim().slice(0, 10)
        : ''
    const targetDate = expected.trim().slice(0, 10)
    if (!actualDate || !targetDate) return false
    switch (rule.operator) {
      case 'equals': return actualDate === targetDate
      case 'notEquals': return actualDate !== targetDate
      case 'gt': return actualDate > targetDate
      case 'gte': return actualDate >= targetDate
      case 'lt': return actualDate < targetDate
      case 'lte': return actualDate <= targetDate
      case 'between': {
        const upper = (rule.valueTo ?? '').trim().slice(0, 10)
        if (!upper) return false
        return actualDate >= targetDate && actualDate <= upper
      }
      default: return false
    }
  }

  if (type === 'select') {
    const actualValues = Array.isArray(raw) ? raw.map(String) : raw === null || raw === undefined ? [] : [String(raw)]
    if (rule.operator === 'in') {
      const targets = new Set(expected.split(',').map(part => part.trim()).filter(Boolean))
      return actualValues.some(item => targets.has(item))
    }
    const matches = actualValues.includes(expected)
    return rule.operator === 'equals' ? matches : !matches
  }

  const actualText = foldSearchText(raw === null || raw === undefined ? '' : String(raw), locale)
  const targetText = foldSearchText(expected, locale)
  switch (rule.operator) {
    case 'equals': return actualText === targetText
    case 'notEquals': return actualText !== targetText
    case 'contains': return actualText.includes(targetText)
    case 'notContains': return !actualText.includes(targetText)
    case 'startsWith': return actualText.startsWith(targetText)
    case 'endsWith': return actualText.endsWith(targetText)
    default: return false
  }
}

/** Evaluates a filter group against a single record. An empty group matches all records. */
export function evaluateFilterGroup<T extends Record<string, unknown>>(
  group: FilterGroup,
  record: T,
  fields: readonly FilterFieldDefinition[],
  options: { locale?: string; getValue?: (record: T, field: string) => unknown } = {},
): boolean {
  const fieldMap = new Map(fields.map(item => [item.name, item]))
  const read = options.getValue ?? ((item: T, field: string) => item[field])
  const visit = (current: FilterGroup): boolean => {
    if (!current.items.length) return true
    if (current.combinator === 'and') {
      return current.items.every(node =>
        node.kind === 'group' ? visit(node) : evaluateRule(node, read(record, node.field), fieldMap.get(node.field), options.locale),
      )
    }
    return current.items.some(node =>
      node.kind === 'group' ? visit(node) : evaluateRule(node, read(record, node.field), fieldMap.get(node.field), options.locale),
    )
  }
  return visit(group)
}

/** Formats a filter group into a compact human-readable expression. */
export function formatFilterSummary(
  group: FilterGroup,
  fields: readonly FilterFieldDefinition[],
  labels?: Partial<FilterSummaryLabels>,
): string {
  const fieldMap = new Map(fields.map(item => [item.name, item]))
  const andText = labels?.and ?? 'AND'
  const orText = labels?.or ?? 'OR'
  const operatorText = { ...defaultSummaryOperators, ...labels?.operators }

  const formatNode = (node: FilterNode, isRoot: boolean): string => {
    if (node.kind === 'rule') {
      const field = fieldMap.get(node.field)
      const name = field?.label ?? node.field
      const op = operatorText[node.operator]
      const slots = operatorValueCount(node.operator)
      if (slots === 0) return `${name} ${op}`
      const formatValue = (val: string | undefined) => {
        if (!val) return '""'
        const option = field?.options?.find(item => item.value === val)
        return option ? option.label : val
      }
      if (slots === 2) return `${name} ${op} ${formatValue(node.value)} – ${formatValue(node.valueTo)}`
      return `${name} ${op} ${formatValue(node.value)}`
    }
    const joiner = ` ${node.combinator === 'and' ? andText : orText} `
    const parts = node.items.map(child => formatNode(child, false)).filter(Boolean)
    if (!parts.length) return ''
    const joined = parts.join(joiner)
    return isRoot || parts.length === 1 ? joined : `(${joined})`
  }

  return formatNode(group, true)
}
