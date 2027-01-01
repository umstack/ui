import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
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
  /** The accepted values when `operator` is `in`. */
  values?: string[]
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
  booleanTrue: string
  booleanFalse: string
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

const filterSummaryLabels = /* @__PURE__ */ labelTable<FilterSummaryLabels>(({ t }) => ({
  and: t('filterBuilder.summaryAnd', 'AND'),
  or: t('filterBuilder.summaryOr', 'OR'),
  booleanTrue: t('filterBuilder.booleanTrue', 'Yes'),
  booleanFalse: t('filterBuilder.booleanFalse', 'No'),
  operators: {
    equals: t('filterBuilder.summaryEquals', 'is'),
    notEquals: t('filterBuilder.summaryNotEquals', 'is not'),
    contains: t('filterBuilder.contains', 'contains'),
    notContains: t('filterBuilder.notContains', 'does not contain'),
    startsWith: t('filterBuilder.startsWith', 'starts with'),
    endsWith: t('filterBuilder.endsWith', 'ends with'),
    gt: '>',
    gte: '>=',
    lt: '<',
    lte: '<=',
    between: t('filterBuilder.between', 'between'),
    in: t('filterBuilder.summaryIn', 'in'),
    isEmpty: t('filterBuilder.isEmpty', 'is empty'),
    isNotEmpty: t('filterBuilder.isNotEmpty', 'is not empty'),
  },
}))

/** Deepest nesting that a filter can have, counting the root group. The builder never goes past it. */
export const maxFilterDepth = 12

function collectIds(node: FilterNode, ids: Set<string>): Set<string> {
  ids.add(node.id)
  if (node.kind === 'group') for (const item of node.items) collectIds(item, ids)
  return ids
}

/**
 * Hands out ids that `root` does not use yet. They depend only on the filter, so a server and a browser that build
 * the same filter agree. The count goes on between calls, so a long filter without ids takes linear time.
 */
function createIds(root: FilterNode): (prefix: 'grp' | 'rule') => string {
  const used = collectIds(root, new Set())
  const last = { grp: 0, rule: 0 }
  return prefix => {
    let id: string
    do id = `${prefix}-${++last[prefix]}`
    while (used.has(id))
    return id
  }
}

/** Gives a new id to every node whose id is empty or already used earlier in the filter. */
export function uniqueFilterIds(root: FilterGroup): FilterGroup {
  const freeId = createIds(root)
  const seen = new Set<string>()
  const visit = <T extends FilterNode>(node: T): T => {
    const id = node.id && !seen.has(node.id) ? node.id : freeId(node.kind === 'group' ? 'grp' : 'rule')
    seen.add(id)
    if (node.kind === 'rule') return id === node.id ? node : { ...node, id }
    const items = node.items.map(visit)
    return id === node.id && items.every((item, index) => item === node.items[index]) ? node : { ...node, id, items }
  }
  return visit(root)
}

/** Default operator list for a field type. */
export function defaultOperatorsForFieldType(type: FilterFieldType): readonly FilterOperator[] {
  return operatorsByType[type]
}

/** Operators allowed for a specific field definition. Operators that its type cannot compare are left out. */
export function operatorsForField(field: FilterFieldDefinition | undefined): readonly FilterOperator[] {
  if (!field) return textOperators
  const supported = operatorsByType[field.type]
  const chosen = field.operators?.filter(item => supported.includes(item) || operatorValueCount(item) === 0)
  return chosen?.length ? chosen : supported
}

/** Number of value inputs required by an operator (`0`, `1`, or `2`). `in` has one, which holds a list. */
export function operatorValueCount(operator: FilterOperator): 0 | 1 | 2 {
  if (operator === 'isEmpty' || operator === 'isNotEmpty') return 0
  if (operator === 'between') return 2
  return 1
}

/** The value slots that an operator uses, filled from what the rule held before. */
function valueSlots(operator: FilterOperator, field: FilterFieldDefinition | undefined, from: FilterRulePatch): Pick<FilterRule, 'value' | 'valueTo' | 'values'> {
  const count = operatorValueCount(operator)
  if (count === 0) return { value: undefined, valueTo: undefined }
  if (operator === 'in') return { values: from.values ? [...from.values] : from.value ? [from.value] : [] }
  const first = field?.type === 'boolean' ? 'true' : field?.type === 'select' ? field.options?.[0]?.value ?? '' : ''
  const value = from.value ?? from.values?.[0] ?? first
  return count === 2 ? { value, valueTo: from.valueTo ?? '' } : { value }
}

/**
 * Creates a new filter rule using the named field (or the first available field).
 * Without `id`, it gets an id that `createFilterGroup` makes unique in its filter.
 */
export function createFilterRule(fields: readonly FilterFieldDefinition[], fieldName?: string, id?: string): FilterRule {
  const field = (fieldName ? fields.find(item => item.name === fieldName) : undefined) ?? fields[0]
  const operator = operatorsForField(field)[0] ?? 'equals'
  return {
    id: id ?? 'rule-1',
    kind: 'rule',
    field: field?.name ?? fieldName ?? '',
    operator,
    ...valueSlots(operator, field, {}),
  }
}

/** Creates a filter group with the given combinator and optional items. Repeated ids get a new id. */
export function createFilterGroup(
  combinator: FilterCombinator = 'and',
  items: readonly FilterNode[] = [],
  id = '',
): FilterGroup {
  return uniqueFilterIds({ id, kind: 'group', combinator, items: items.map(cloneFilterNode) })
}

/** Deeply clones a filter node so callers never share mutable references. */
export function cloneFilterNode(node: FilterNode): FilterNode {
  if (node.kind === 'rule') return node.values ? { ...node, values: [...node.values] } : { ...node }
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
    const rule = createFilterRule(fields, fieldName, createIds(root)('rule'))
    created = rule.id
    return { ...current, items: [...current.items, rule] }
  })
  return { group, ruleId: created }
}

/** Appends a nested group (containing one initial rule when fields exist) if `depth < maxDepth`. Never goes past `maxFilterDepth`. */
export function addFilterGroup(
  root: FilterGroup,
  groupId: string,
  fields: readonly FilterFieldDefinition[],
  maxDepth = 3,
): { group: FilterGroup; nestedGroupId: string | undefined; ruleId: string | undefined } {
  let nestedGroupId: string | undefined
  let ruleId: string | undefined
  const group = mapGroup(root, groupId, (current, depth) => {
    if (depth + 1 >= Math.min(maxDepth, maxFilterDepth)) return current
    const freeId = createIds(root)
    const initialRule = fields.length ? createFilterRule(fields, undefined, freeId('rule')) : undefined
    const nested = createFilterGroup(current.combinator === 'and' ? 'or' : 'and', initialRule ? [initialRule] : [], freeId('grp'))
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
  values?: readonly string[]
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
    const items = group.items.map((node): FilterNode => {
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
      // A value of another field means nothing here, so only the patch counts then.
      const kept: FilterRulePatch = fieldChanged ? patch : {
        value: patch.value ?? node.value,
        valueTo: patch.valueTo ?? node.valueTo,
        values: patch.values ?? node.values,
      }
      return {
        id: node.id,
        kind: 'rule',
        field: nextFieldName,
        operator: nextOperator,
        ...valueSlots(nextOperator, nextField, kept),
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

/** Why a rule cannot be applied, or `undefined` when it is complete. */
function ruleIssue(rule: FilterRule, field: FilterFieldDefinition | undefined): FilterValidationIssue['code'] | undefined {
  if (!field) return 'unknown-field'
  if (!operatorsForField(field).includes(rule.operator)) return 'invalid-operator'
  const slots = operatorValueCount(rule.operator)
  if (slots === 0) return undefined
  if (rule.operator === 'in') return rule.values?.length ? undefined : 'missing-value'
  const bounds = [rule.value, rule.valueTo].slice(0, slots).map(value => value?.trim() ?? '')
  // Text that folds to nothing, such as a lone apostrophe, would match every record.
  if (bounds.some(value => !value || field.type === 'text' && !foldSearchText(value))) return 'missing-value'
  if (field.type === 'number') {
    if (!bounds.every(isValidNumber)) return 'invalid-number'
    if (slots === 2 && Number(bounds[0]) > Number(bounds[1])) return 'invalid-range'
  } else if (field.type === 'date') {
    if (!bounds.every(isValidIsoDate)) return 'invalid-date'
    if (slots === 2 && bounds[0]! > bounds[1]!) return 'invalid-range'
  } else if (field.type === 'boolean' && toBoolean(bounds[0]) === undefined) {
    return 'missing-value'
  }
  return undefined
}

/**
 * Lists the rules that `evaluateFilterGroup` skips, with the reason. Check that the list is empty before you
 * run a filter from a user or from storage on a server: a skipped rule lets more records through.
 */
export function validateFilterGroup(group: FilterGroup, fields: readonly FilterFieldDefinition[]): FilterValidationIssue[] {
  const fieldMap = new Map(fields.map(item => [item.name, item]))
  const visit = (current: FilterGroup): FilterValidationIssue[] => current.items.flatMap(node => {
    if (node.kind === 'group') return visit(node)
    const code = ruleIssue(node, fieldMap.get(node.field))
    return code ? [{ nodeId: node.id, code }] : []
  })
  return visit(group)
}

/** Serializes a filter group into a compact JSON string suitable for hidden form inputs or URLs. */
export function serializeFilterGroup(group: FilterGroup): string {
  return JSON.stringify(group)
}

export interface FilterParseOptions {
  /** Called with every part that cannot be read. When set, those parts are left out instead of refusing the filter. */
  onSkip?: (part: unknown) => void
}

/** Text of a saved value. Other programs may save numbers and booleans as such. */
function parseValue(raw: unknown): string | undefined {
  return typeof raw === 'string' ? raw : typeof raw === 'number' || typeof raw === 'boolean' ? String(raw) : undefined
}

function parseRule(record: Record<string, unknown>): FilterRule | undefined {
  const { id, field, operator, value, valueTo, values } = record
  if (typeof field !== 'string' || !allOperators.has(operator as FilterOperator)) return undefined
  if ([value, valueTo].some(raw => raw !== undefined && raw !== null && parseValue(raw) === undefined)) return undefined
  if (values !== undefined && values !== null && !(Array.isArray(values) && values.every(raw => parseValue(raw) !== undefined))) return undefined
  const rule: FilterRule = { id: typeof id === 'string' ? id : '', kind: 'rule', field, operator: operator as FilterOperator }
  const first = parseValue(value)
  const second = parseValue(valueTo)
  if (first !== undefined) rule.value = first
  if (second !== undefined) rule.valueTo = second
  if (Array.isArray(values)) rule.values = values.map(String)
  return rule
}

function parseNode(raw: unknown, depth: number, onSkip: FilterParseOptions['onSkip']): FilterNode | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const record = raw as Record<string, unknown>
  if (record.kind === 'rule') return parseRule(record)
  if (record.kind !== 'group' || depth > maxFilterDepth) return undefined
  const { id, combinator } = record
  if (combinator !== 'and' && combinator !== 'or' || !Array.isArray(record.items)) return undefined
  const items: FilterNode[] = []
  for (const child of record.items) {
    const parsed = parseNode(child, depth + 1, onSkip)
    if (parsed) items.push(parsed)
    else if (onSkip) onSkip(child)
    else return undefined
  }
  return { id: typeof id === 'string' ? id : '', kind: 'group', combinator, items }
}

/**
 * Reads a filter saved with `serializeFilterGroup`. Returns `undefined` when any part of it cannot be read, because
 * a filter without one of its rules lets more records through. Pass `onSkip` to keep the readable rest instead.
 * Fields and values are not checked here: use `validateFilterGroup`.
 */
export function parseFilterGroup(input: string, options: FilterParseOptions = {}): FilterGroup | undefined {
  let parsed: unknown
  try {
    parsed = JSON.parse(input)
  } catch {
    return undefined
  }
  const node = parseNode(parsed, 1, options.onSkip)
  return node?.kind === 'group' ? uniqueFilterIds(node) : undefined
}

function toBoolean(raw: unknown): boolean | undefined {
  const text = String(raw).trim().toLowerCase()
  return ['true', '1', 'yes'].includes(text) ? true : ['false', '0', 'no'].includes(text) ? false : undefined
}

function isBlank(raw: unknown): boolean {
  if (raw === null || raw === undefined) return true
  if (typeof raw === 'string') return raw.trim() === ''
  if (Array.isArray(raw)) return raw.length === 0
  return false
}

const dateTimePattern = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}(?::\d{2})?)(?:\.\d+)?\s*(?:(Z)|([+-]\d{2}):?(\d{2})?)?)?$/i

/** Reads the calendar day of a record value. A moment in time becomes the day it falls on in the chosen time zone. */
function createDayReader(timeZone: string | undefined): (raw: unknown) => string | undefined {
  const format = timeZone === undefined ? undefined : new Intl.DateTimeFormat('en-US-u-ca-gregory-nu-latn', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  })
  const dayOf = (moment: Date): string | undefined => {
    if (Number.isNaN(moment.getTime())) return undefined
    const parts = format?.formatToParts(moment)
    const [year, month, day] = parts
      ? (['year', 'month', 'day'] as const).map(type => parts.find(part => part.type === type)!.value)
      : [moment.getFullYear(), moment.getMonth() + 1, moment.getDate()].map(String)
    return `${year!.padStart(4, '0')}-${month!.padStart(2, '0')}-${day!.padStart(2, '0')}`
  }
  return raw => {
    if (raw instanceof Date) return dayOf(raw)
    const match = typeof raw === 'string' ? dateTimePattern.exec(raw.trim()) : undefined
    if (!match) return undefined
    const [, day, time, utc, hours, minutes = '00'] = match
    if (!utc && !hours) return day
    return dayOf(new Date(`${day}T${time}${utc ? 'Z' : `${hours}:${minutes}`}`))
  }
}

export interface FilterEvaluationOptions<T> {
  /** Locale for case folding of text. */
  locale?: string
  /**
   * IANA time zone that decides on which day a `Date` or a timestamp with an offset falls. Defaults to the
   * zone of the runtime, so set it on a server. Dates without an offset are compared as written.
   */
  timeZone?: string
  /** Reads a field of a record. Defaults to the property with the name of the field. */
  getValue?: (record: T, field: string) => unknown
}

type ValueTest = (raw: unknown) => boolean

/** Test of the comparable form of a value. `read` returns `undefined` for a value that is missing or unreadable. */
function compareTest<V extends string | number | boolean>(rule: FilterRule, read: (raw: unknown) => V | undefined): ValueTest {
  const target = read(rule.value)!
  const upper = rule.operator === 'between' ? read(rule.valueTo)! : target
  const tests: Partial<Record<FilterOperator, (actual: V) => boolean>> = {
    equals: actual => actual === target,
    gt: actual => actual > target,
    gte: actual => actual >= target,
    lt: actual => actual < target,
    lte: actual => actual <= target,
    between: actual => actual >= target && actual <= upper,
    contains: actual => String(actual).includes(String(target)),
    startsWith: actual => String(actual).startsWith(String(target)),
    endsWith: actual => String(actual).endsWith(String(target)),
  }
  const negated = rule.operator === 'notEquals' ? 'equals' : rule.operator === 'notContains' ? 'contains' : undefined
  const test = tests[negated ?? rule.operator]!
  // A record without a value fails every comparison, and so it passes "is not" and "does not contain".
  return raw => {
    const actual = isBlank(raw) ? undefined : read(raw)
    return (actual !== undefined && test(actual)) !== !!negated
  }
}

function ruleTest(rule: FilterRule, field: FilterFieldDefinition, locale: string | undefined, readDay: (raw: unknown) => string | undefined): ValueTest {
  if (rule.operator === 'isEmpty') return isBlank
  if (rule.operator === 'isNotEmpty') return raw => !isBlank(raw)
  switch (field.type) {
    case 'boolean': return compareTest(rule, toBoolean)
    case 'date': return compareTest(rule, readDay)
    case 'number': return compareTest(rule, raw => {
      const number = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw) : NaN
      return Number.isFinite(number) ? number : undefined
    })
    case 'text': return compareTest(rule, raw => foldSearchText(String(raw).trim(), locale))
    case 'select': {
      const targets = new Set(rule.operator === 'in' ? rule.values : [rule.value])
      const wanted = rule.operator !== 'notEquals'
      return raw => (Array.isArray(raw) ? raw : isBlank(raw) ? [] : [raw]).some(item => targets.has(String(item))) === wanted
    }
  }
}

/**
 * Prepares a filter for many records. Rules that are not complete, and groups with nothing to apply, are left out:
 * they neither hide records nor let more through an "or" group. A filter with nothing to apply keeps every record.
 */
export function createFilterPredicate<T extends object>(
  group: FilterGroup,
  fields: readonly FilterFieldDefinition[],
  options: FilterEvaluationOptions<T> = {},
): (record: T) => boolean {
  const fieldMap = new Map(fields.map(item => [item.name, item]))
  const read = options.getValue ?? ((record: T, field: string) => (record as Record<string, unknown>)[field])
  const readDay = createDayReader(options.timeZone)
  const compile = (node: FilterNode): ((record: T) => boolean) | undefined => {
    if (node.kind === 'rule') {
      const field = fieldMap.get(node.field)
      if (!field || ruleIssue(node, field)) return undefined
      const test = ruleTest(node, field, options.locale, readDay)
      return record => test(read(record, node.field))
    }
    const tests = node.items.map(compile).filter(test => test !== undefined)
    if (!tests.length) return undefined
    return node.combinator === 'and' ? record => tests.every(test => test(record)) : record => tests.some(test => test(record))
  }
  return compile(group) ?? (() => true)
}

/** Evaluates a filter group against a single record. For a list of records, `createFilterPredicate` is faster. */
export function evaluateFilterGroup<T extends object>(
  group: FilterGroup,
  record: T,
  fields: readonly FilterFieldDefinition[],
  options: FilterEvaluationOptions<T> = {},
): boolean {
  return createFilterPredicate(group, fields, options)(record)
}

/**
 * Formats the part of a filter that is applied as a compact human-readable expression. Pass the `i18n` of the locale
 * provider for the words of its language; `labels` win over it.
 */
export function formatFilterSummary(
  group: FilterGroup,
  fields: readonly FilterFieldDefinition[],
  labels?: Partial<Omit<FilterSummaryLabels, 'operators'>> & { operators?: Partial<FilterSummaryLabels['operators']> },
  i18n?: I18nContextValue,
): string {
  const fieldMap = new Map(fields.map(item => [item.name, item]))
  const texts = filterSummaryLabels(undefined, i18n)
  const operatorText = { ...texts.operators, ...labels?.operators }

  const formatNode = (node: FilterNode, isRoot: boolean): string => {
    if (node.kind === 'rule') {
      const field = fieldMap.get(node.field)
      if (!field || ruleIssue(node, field)) return ''
      const formatValue = (value: string) => field.type === 'boolean'
        ? value === 'true' ? labels?.booleanTrue ?? texts.booleanTrue : labels?.booleanFalse ?? texts.booleanFalse
        : field.options?.find(item => item.value === value)?.label ?? value
      const values = node.operator === 'in' ? node.values! : [node.value!, node.valueTo!].slice(0, operatorValueCount(node.operator))
      return [field.label, operatorText[node.operator], values.map(formatValue).join(node.operator === 'in' ? ', ' : ' – ')].filter(Boolean).join(' ')
    }
    const parts = node.items.map(child => formatNode(child, false)).filter(Boolean)
    const joined = parts.join(` ${node.combinator === 'and' ? labels?.and ?? texts.and : labels?.or ?? texts.or} `)
    return isRoot || parts.length <= 1 ? joined : `(${joined})`
  }

  return formatNode(group, true)
}
