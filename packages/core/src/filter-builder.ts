import { mergeAriaIds } from './a11y.js'
import {
  addFilterGroup,
  addFilterRule,
  cloneFilterNode,
  countFilterRules,
  createFilterGroup,
  operatorValueCount,
  operatorsForField,
  removeFilterNode,
  serializeFilterGroup,
  updateFilterCombinator,
  updateFilterRule,
  validateFilterGroup,
} from './filter-model.js'
import type {
  FilterCombinator,
  FilterFieldDefinition,
  FilterGroup,
  FilterOperator,
  FilterRule,
  FilterRulePatch,
} from './filter-model.js'
import type { ValidationBehavior } from './types.js'

export interface FilterBuilderLabels {
  field: string
  combinator: string
  matchAll: string
  matchAny: string
  selectField: string
  selectOperator: string
  value: string
  valueFrom: string
  valueTo: string
  booleanTrue: string
  booleanFalse: string
  addRule: string
  addGroup: string
  removeRule: string
  removeGroup: string
  clear: string
  empty: string
  required: string
  invalid: string
  ruleAdded: string
  ruleRemoved: string
  groupAdded: string
  groupRemoved: string
  cleared: string
  operators: Readonly<Record<FilterOperator, string>>
}

export interface FilterBuilderOptions {
  fields: readonly FilterFieldDefinition[]
  value?: FilterGroup
  defaultValue?: FilterGroup
  /** Maximum nesting depth of groups (root is depth 1). Defaults to `3`. */
  maxDepth?: number
  /** Show the "Add group" button for nested AND/OR logic. Defaults to `true`. */
  allowGroups?: boolean
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
  label?: string
  ariaLabel?: string
  ariaLabelledby?: string
  ariaDescribedby?: string
  description?: string
  errorMessage?: string
  validationBehavior?: ValidationBehavior
  labels?: Partial<Omit<FilterBuilderLabels, 'operators'>> & {
    operators?: Partial<Readonly<Record<FilterOperator, string>>>
  }
}

export interface FilterBuilderView {
  group: FilterGroup
  serialized: string
  ruleCount: number
  labels: FilterBuilderLabels
  groupLabel: string | undefined
  groupLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  customValidity: string
  behavior: ValidationBehavior
  locked: boolean
  status: string
}

const defaultOperatorLabels: Readonly<Record<FilterOperator, string>> = {
  equals: 'equals',
  notEquals: 'does not equal',
  contains: 'contains',
  notContains: 'does not contain',
  startsWith: 'starts with',
  endsWith: 'ends with',
  gt: 'greater than',
  gte: 'at least',
  lt: 'less than',
  lte: 'at most',
  between: 'between',
  in: 'is one of',
  isEmpty: 'is empty',
  isNotEmpty: 'is not empty',
}

const defaultLabels: FilterBuilderLabels = {
  field: 'Filters',
  combinator: 'Match mode',
  matchAll: 'Match all (AND)',
  matchAny: 'Match any (OR)',
  selectField: 'Field',
  selectOperator: 'Condition',
  value: 'Value',
  valueFrom: 'From',
  valueTo: 'To',
  booleanTrue: 'Yes',
  booleanFalse: 'No',
  addRule: 'Add condition',
  addGroup: 'Add group',
  removeRule: 'Remove condition',
  removeGroup: 'Remove group',
  clear: 'Clear all',
  empty: 'No conditions yet.',
  required: 'Add at least one complete condition.',
  invalid: 'Complete all filter conditions.',
  ruleAdded: 'Condition added.',
  ruleRemoved: 'Condition removed.',
  groupAdded: 'Filter group added.',
  groupRemoved: 'Filter group removed.',
  cleared: 'All conditions cleared.',
  operators: defaultOperatorLabels,
}

function initialGroup(defaultValue?: FilterGroup): FilterGroup {
  return defaultValue ? (cloneFilterNode(defaultValue) as FilterGroup) : createFilterGroup('and', [], 'grp-root')
}

/** Shared state machine for FilterBuilder across all seven adapters. */
export class FilterBuilderState {
  noValidate = false
  private readonly id: string
  private options: FilterBuilderOptions
  private internalGroup: FilterGroup
  private touched = false
  private status = ''

  constructor(id: string, options: FilterBuilderOptions) {
    this.id = id
    this.options = options
    this.internalGroup = initialGroup(options.defaultValue)
  }

  get fields(): readonly FilterFieldDefinition[] { return this.options.fields }
  get maxDepth(): number { return Math.max(1, this.options.maxDepth ?? 3) }
  get allowGroups(): boolean { return this.options.allowGroups !== false }
  get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  get disabled(): boolean { return !!this.options.disabled }
  get readOnly(): boolean { return !!this.options.readOnly }
  get group(): FilterGroup { return this.options.value ?? this.internalGroup }

  get labels(): FilterBuilderLabels {
    const custom = this.options.labels
    return {
      ...defaultLabels,
      ...custom,
      operators: { ...defaultOperatorLabels, ...custom?.operators },
    }
  }

  sync(options: FilterBuilderOptions): void {
    this.options = options
  }

  private commit(next: FilterGroup, announcement?: string): FilterGroup {
    if (this.options.value === undefined) this.internalGroup = next
    if (announcement !== undefined) this.status = announcement
    return next
  }

  setCombinator(groupId: string, combinator: FilterCombinator): FilterGroup | undefined {
    if (this.locked) return undefined
    const next = updateFilterCombinator(this.group, groupId, combinator)
    if (next === this.group) return undefined
    return this.commit(next, combinator === 'and' ? this.labels.matchAll : this.labels.matchAny)
  }

  addRule(groupId: string): { group: FilterGroup; ruleId: string | undefined } | undefined {
    if (this.locked || !this.fields.length) return undefined
    const result = addFilterRule(this.group, groupId, this.fields)
    if (result.group === this.group) return undefined
    this.commit(result.group, this.labels.ruleAdded)
    return result
  }

  addGroup(groupId: string): { group: FilterGroup; nestedGroupId: string | undefined; ruleId: string | undefined } | undefined {
    if (this.locked || !this.allowGroups) return undefined
    const result = addFilterGroup(this.group, groupId, this.fields, this.maxDepth)
    if (result.group === this.group) return undefined
    this.commit(result.group, this.labels.groupAdded)
    return result
  }

  updateRule(ruleId: string, patch: FilterRulePatch): FilterGroup | undefined {
    if (this.locked) return undefined
    const next = updateFilterRule(this.group, ruleId, patch, this.fields)
    if (next === this.group) return undefined
    return this.commit(next)
  }

  removeNode(nodeId: string, kind: 'rule' | 'group'): FilterGroup | undefined {
    if (this.locked) return undefined
    const next = removeFilterNode(this.group, nodeId)
    if (next === this.group) return undefined
    return this.commit(next, kind === 'group' ? this.labels.groupRemoved : this.labels.ruleRemoved)
  }

  clearAll(): FilterGroup | undefined {
    if (this.locked || !this.group.items.length) return undefined
    const next = createFilterGroup(this.group.combinator, [], this.group.id)
    return this.commit(next, this.labels.cleared)
  }

  reset(): void {
    this.internalGroup = initialGroup(this.options.defaultValue)
    this.touched = false
    this.status = ''
  }

  showValidation(): void {
    this.touched = true
  }

  get view(): FilterBuilderView {
    const labels = this.labels
    const group = this.group
    const ruleCount = countFilterRules(group)
    const issues = validateFilterGroup(group, this.fields)
    const behavior: ValidationBehavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')

    let validationError = ''
    if (this.options.required && ruleCount === 0) validationError = labels.required
    else if (issues.length > 0 && (this.options.required || this.touched)) validationError = labels.invalid

    const externalError = this.options.errorMessage ?? ''
    const error = externalError || (this.touched ? validationError : '')
    const customValidity = behavior === 'native' ? (externalError || validationError) : ''

    const labelId = this.options.label ? `${this.id}-label` : undefined
    const groupLabelledby = mergeAriaIds(this.options.ariaLabelledby, labelId)
    const groupLabel = groupLabelledby ? undefined : (this.options.ariaLabel ?? labels.field)
    const describedBy = mergeAriaIds(
      this.options.ariaDescribedby,
      this.options.description ? `${this.id}-description` : undefined,
      error ? `${this.id}-error` : undefined,
    )

    return {
      group,
      serialized: serializeFilterGroup(group),
      ruleCount,
      labels,
      groupLabel,
      groupLabelledby,
      describedBy,
      error,
      customValidity,
      behavior,
      locked: this.locked,
      status: this.status,
    }
  }
}

export interface FilterBuilderBinding {
  onValueChange(group: FilterGroup): void
  render(): void
}

/**
 * Renders the recursive filter groups and rules inside `.filter-builder-body` and wires all native controls.
 * Keeping the DOM builder in core ensures identical HTML, ARIA, and focus behavior across all seven adapters.
 */
export class FilterBuilderController {
  private readonly root: HTMLElement
  private readonly state: FilterBuilderState
  private readonly binding: FilterBuilderBinding
  private events: AbortController | undefined
  private resets = new Set<ReturnType<typeof setTimeout>>()
  private lastStructureKey = ''
  private pendingFocusSelector: string | undefined

  constructor(root: HTMLElement, state: FilterBuilderState, binding: FilterBuilderBinding) {
    this.root = root
    this.state = state
    this.binding = binding
  }

  connect(): void {
    if (this.events) return
    this.events = new AbortController()
    const { signal } = this.events

    this.root.addEventListener('click', event => {
      if (!(event.target instanceof Element)) return
      const button = event.target.closest<HTMLButtonElement>('button[data-fb-action]')
      if (!button || !this.root.contains(button)) return
      const action = button.dataset.fbAction
      const id = button.dataset.fbId ?? ''
      if (action === 'combinator') {
        const combinator = button.dataset.fbCombinator as FilterCombinator | undefined
        if (!combinator) return
        const next = this.state.setCombinator(id, combinator)
        if (next) this.notify(next)
      } else if (action === 'add-rule') {
        const result = this.state.addRule(id)
        if (result) {
          this.pendingFocusSelector = result.ruleId ? `[data-fb-rule-field="${CSS.escape(result.ruleId)}"]` : undefined
          this.notify(result.group)
        }
      } else if (action === 'add-group') {
        const result = this.state.addGroup(id)
        if (result) {
          this.pendingFocusSelector = result.ruleId ? `[data-fb-rule-field="${CSS.escape(result.ruleId)}"]` : undefined
          this.notify(result.group)
        }
      } else if (action === 'remove-rule') {
        const next = this.state.removeNode(id, 'rule')
        if (next) {
          this.pendingFocusSelector = '[data-fb-action="add-rule"]'
          this.notify(next)
        }
      } else if (action === 'remove-group') {
        const next = this.state.removeNode(id, 'group')
        if (next) {
          this.pendingFocusSelector = '[data-fb-action="add-rule"]'
          this.notify(next)
        }
      } else if (action === 'clear') {
        const next = this.state.clearAll()
        if (next) {
          this.pendingFocusSelector = '[data-fb-action="add-rule"]'
          this.notify(next)
        }
      }
    }, { signal })

    this.root.addEventListener('change', event => {
      const target = event.target
      if (!(target instanceof HTMLSelectElement)) return
      const ruleId = target.dataset.fbRuleId
      if (!ruleId) return
      const role = target.dataset.fbRole
      if (role === 'field') {
        const next = this.state.updateRule(ruleId, { field: target.value })
        if (next) this.notify(next)
      } else if (role === 'operator') {
        const next = this.state.updateRule(ruleId, { operator: target.value as FilterOperator })
        if (next) this.notify(next)
      } else if (role === 'value') {
        const next = this.state.updateRule(ruleId, { value: target.value })
        if (next) this.notify(next)
      }
    }, { signal })

    this.root.addEventListener('input', event => {
      const target = event.target
      if (!(target instanceof HTMLInputElement) || target.classList.contains('filter-builder-value')) return
      const ruleId = target.dataset.fbRuleId
      if (!ruleId) return
      const role = target.dataset.fbRole
      if (role === 'value') {
        const next = this.state.updateRule(ruleId, { value: target.value })
        if (next) this.notify(next, false)
      } else if (role === 'value-to') {
        const next = this.state.updateRule(ruleId, { valueTo: target.value })
        if (next) this.notify(next, false)
      }
    }, { signal })

    this.root.addEventListener('focusout', event => {
      if (event.relatedTarget instanceof Node && this.root.contains(event.relatedTarget)) return
      queueMicrotask(() => {
        if (signal.aborted || this.root.contains(this.root.ownerDocument.activeElement)) return
        this.state.showValidation()
        this.sync()
        this.binding.render()
      })
    }, { signal })

    this.root.addEventListener('invalid', () => {
      this.state.showValidation()
      this.sync()
      this.binding.render()
      this.root.querySelector<HTMLElement>('.filter-builder-body button, .filter-builder-body select, .filter-builder-body input')?.focus()
    }, { capture: true, signal })

    const form = this.root.closest('form')
    if (form) {
      form.addEventListener('submit', () => {
        this.state.showValidation()
        this.sync()
        this.binding.render()
      }, { signal })
      form.addEventListener('reset', event => {
        const task = setTimeout(() => {
          this.resets.delete(task)
          if (event.defaultPrevented) return
          this.state.reset()
          this.lastStructureKey = ''
          this.sync()
          this.binding.render()
        }, 0)
        this.resets.add(task)
      }, { signal })
      const readNoValidate = () => {
        if (this.state.noValidate === form.noValidate) return
        this.state.noValidate = form.noValidate
        this.sync()
        this.binding.render()
      }
      const observer = new MutationObserver(readNoValidate)
      observer.observe(form, { attributes: true, attributeFilter: ['novalidate'] })
      signal.addEventListener('abort', () => observer.disconnect(), { once: true })
      readNoValidate()
    }

    this.sync()
  }

  disconnect(): void {
    this.events?.abort()
    this.events = undefined
    for (const task of this.resets) clearTimeout(task)
    this.resets.clear()
    this.lastStructureKey = ''
  }

  private notify(next: FilterGroup, rebuild = true): void {
    if (rebuild) this.lastStructureKey = ''
    this.syncHidden()
    this.binding.onValueChange(next)
    this.sync()
    this.binding.render()
  }

  private syncHidden(): void {
    const { view } = this.state
    const hidden = this.root.querySelector<HTMLInputElement>('.filter-builder-value')
    if (hidden) {
      if (hidden.value !== view.serialized) hidden.value = view.serialized
      hidden.setCustomValidity(view.customValidity)
    }
  }

  private structureKey(): string {
    const { group, locked, labels } = this.state.view
    const fieldKey = this.state.fields.map(f => `${f.name}:${f.type}:${f.label}:${f.options?.length ?? 0}`).join('|')
    const walk = (node: FilterGroup | FilterRule): string => {
      if (node.kind === 'rule') return `r:${node.id}:${node.field}:${node.operator}`
      return `g:${node.id}:${node.combinator}[${node.items.map(walk).join(',')}]`
    }
    return `${locked}|${this.state.allowGroups}|${this.state.maxDepth}|${fieldKey}|${labels.addRule}|${labels.matchAll}|${walk(group)}`
  }

  sync(): void {
    this.syncHidden()
    const body = this.root.querySelector<HTMLElement>('.filter-builder-body')
    if (!body) return
    const key = this.structureKey()
    if (key !== this.lastStructureKey) {
      this.lastStructureKey = key
      const doc = this.root.ownerDocument
      body.replaceChildren(this.renderGroup(doc, this.state.group, 1, true))
      if (this.pendingFocusSelector) {
        const target = body.querySelector<HTMLElement>(this.pendingFocusSelector)
        this.pendingFocusSelector = undefined
        target?.focus()
      }
    } else {
      this.syncRuleValues(body, this.state.group)
    }
  }

  private syncRuleValues(body: HTMLElement, group: FilterGroup): void {
    for (const node of group.items) {
      if (node.kind === 'group') {
        this.syncRuleValues(body, node)
        continue
      }
      const primary = body.querySelector<HTMLInputElement | HTMLSelectElement>(`[data-fb-rule-id="${CSS.escape(node.id)}"][data-fb-role="value"]`)
      if (primary && primary.value !== (node.value ?? '')) primary.value = node.value ?? ''
      const secondary = body.querySelector<HTMLInputElement>(`[data-fb-rule-id="${CSS.escape(node.id)}"][data-fb-role="value-to"]`)
      if (secondary && secondary.value !== (node.valueTo ?? '')) secondary.value = node.valueTo ?? ''
    }
  }

  private renderGroup(doc: Document, group: FilterGroup, depth: number, isRoot: boolean): HTMLElement {
    const labels = this.state.labels
    const locked = this.state.locked
    const container = doc.createElement('div')
    container.className = 'filter-builder-group'
    container.dataset.depth = String(depth)
    container.dataset.combinator = group.combinator
    if (!isRoot) {
      container.setAttribute('role', 'group')
      container.setAttribute('aria-label', group.combinator === 'and' ? labels.matchAll : labels.matchAny)
    }

    const header = doc.createElement('div')
    header.className = 'filter-builder-group-header'

    const combinatorGroup = doc.createElement('div')
    combinatorGroup.className = 'filter-builder-combinator'
    combinatorGroup.setAttribute('role', 'group')
    combinatorGroup.setAttribute('aria-label', labels.combinator)

    for (const mode of ['and', 'or'] as const) {
      const btn = doc.createElement('button')
      btn.type = 'button'
      btn.className = 'filter-builder-combinator-btn'
      btn.dataset.fbAction = 'combinator'
      btn.dataset.fbId = group.id
      btn.dataset.fbCombinator = mode
      btn.setAttribute('aria-pressed', String(group.combinator === mode))
      btn.disabled = locked
      btn.textContent = mode === 'and' ? labels.matchAll : labels.matchAny
      combinatorGroup.append(btn)
    }
    header.append(combinatorGroup)

    const actions = doc.createElement('div')
    actions.className = 'filter-builder-group-actions'
    if (isRoot && group.items.length > 0 && !locked) {
      const clearBtn = doc.createElement('button')
      clearBtn.type = 'button'
      clearBtn.className = 'filter-builder-action filter-builder-clear'
      clearBtn.dataset.fbAction = 'clear'
      clearBtn.dataset.fbId = group.id
      clearBtn.textContent = labels.clear
      actions.append(clearBtn)
    }
    if (!isRoot && !locked) {
      const removeGroupBtn = doc.createElement('button')
      removeGroupBtn.type = 'button'
      removeGroupBtn.className = 'filter-builder-action filter-builder-remove'
      removeGroupBtn.dataset.fbAction = 'remove-group'
      removeGroupBtn.dataset.fbId = group.id
      removeGroupBtn.setAttribute('aria-label', labels.removeGroup)
      removeGroupBtn.textContent = labels.removeGroup
      actions.append(removeGroupBtn)
    }
    if (actions.childElementCount > 0) header.append(actions)
    container.append(header)

    const list = doc.createElement('div')
    list.className = 'filter-builder-items'
    if (group.items.length === 0) {
      const empty = doc.createElement('p')
      empty.className = 'filter-builder-empty'
      empty.textContent = labels.empty
      list.append(empty)
    } else {
      for (const node of group.items) {
        list.append(
          node.kind === 'group'
            ? this.renderGroup(doc, node, depth + 1, false)
            : this.renderRule(doc, node),
        )
      }
    }
    container.append(list)

    const footer = doc.createElement('div')
    footer.className = 'filter-builder-group-footer'

    const addRuleBtn = doc.createElement('button')
    addRuleBtn.type = 'button'
    addRuleBtn.className = 'filter-builder-action filter-builder-add-rule'
    addRuleBtn.dataset.fbAction = 'add-rule'
    addRuleBtn.dataset.fbId = group.id
    addRuleBtn.disabled = locked || this.state.fields.length === 0
    addRuleBtn.textContent = labels.addRule
    footer.append(addRuleBtn)

    if (this.state.allowGroups && depth < this.state.maxDepth) {
      const addGroupBtn = doc.createElement('button')
      addGroupBtn.type = 'button'
      addGroupBtn.className = 'filter-builder-action filter-builder-add-group'
      addGroupBtn.dataset.fbAction = 'add-group'
      addGroupBtn.dataset.fbId = group.id
      addGroupBtn.disabled = locked || this.state.fields.length === 0
      addGroupBtn.textContent = labels.addGroup
      footer.append(addGroupBtn)
    }

    container.append(footer)
    return container
  }

  private renderRule(doc: Document, rule: FilterRule): HTMLElement {
    const labels = this.state.labels
    const locked = this.state.locked
    const fields = this.state.fields
    const field = fields.find(item => item.name === rule.field) ?? fields[0]

    const row = doc.createElement('div')
    row.className = 'filter-builder-rule'
    row.dataset.ruleId = rule.id

    const fieldSelect = doc.createElement('select')
    fieldSelect.className = 'filter-builder-select filter-builder-field'
    fieldSelect.dataset.fbRuleId = rule.id
    fieldSelect.dataset.fbRole = 'field'
    fieldSelect.dataset.fbRuleField = rule.id
    fieldSelect.setAttribute('aria-label', labels.selectField)
    fieldSelect.disabled = locked
    for (const def of fields) {
      const option = doc.createElement('option')
      option.value = def.name
      option.textContent = def.label
      option.selected = def.name === rule.field
      fieldSelect.append(option)
    }
    row.append(fieldSelect)

    const operatorSelect = doc.createElement('select')
    operatorSelect.className = 'filter-builder-select filter-builder-operator'
    operatorSelect.dataset.fbRuleId = rule.id
    operatorSelect.dataset.fbRole = 'operator'
    operatorSelect.setAttribute('aria-label', labels.selectOperator)
    operatorSelect.disabled = locked
    for (const op of operatorsForField(field)) {
      const option = doc.createElement('option')
      option.value = op
      option.textContent = labels.operators[op]
      option.selected = op === rule.operator
      operatorSelect.append(option)
    }
    row.append(operatorSelect)

    const slots = operatorValueCount(rule.operator)
    if (slots > 0) {
      row.append(this.renderValueControl(doc, rule, field, 'value', slots === 2 ? labels.valueFrom : labels.value, rule.value ?? ''))
    }
    if (slots === 2) {
      row.append(this.renderValueControl(doc, rule, field, 'value-to', labels.valueTo, rule.valueTo ?? ''))
    }

    const removeBtn = doc.createElement('button')
    removeBtn.type = 'button'
    removeBtn.className = 'filter-builder-remove-rule'
    removeBtn.dataset.fbAction = 'remove-rule'
    removeBtn.dataset.fbId = rule.id
    removeBtn.setAttribute('aria-label', labels.removeRule)
    removeBtn.disabled = locked
    removeBtn.textContent = '×'
    row.append(removeBtn)

    return row
  }

  private renderValueControl(
    doc: Document,
    rule: FilterRule,
    field: FilterFieldDefinition | undefined,
    role: 'value' | 'value-to',
    ariaLabel: string,
    currentValue: string,
  ): HTMLElement {
    const labels = this.state.labels
    const locked = this.state.locked
    const type = field?.type ?? 'text'

    if (type === 'boolean') {
      const select = doc.createElement('select')
      select.className = 'filter-builder-select filter-builder-input'
      select.dataset.fbRuleId = rule.id
      select.dataset.fbRole = role
      select.setAttribute('aria-label', ariaLabel)
      select.disabled = locked
      for (const [val, text] of [['true', labels.booleanTrue], ['false', labels.booleanFalse]] as const) {
        const option = doc.createElement('option')
        option.value = val
        option.textContent = text
        option.selected = currentValue === val
        select.append(option)
      }
      return select
    }

    if (type === 'select' && rule.operator !== 'in' && field?.options?.length) {
      const select = doc.createElement('select')
      select.className = 'filter-builder-select filter-builder-input'
      select.dataset.fbRuleId = rule.id
      select.dataset.fbRole = role
      select.setAttribute('aria-label', ariaLabel)
      select.disabled = locked
      for (const opt of field.options) {
        const option = doc.createElement('option')
        option.value = opt.value
        option.textContent = opt.label
        option.selected = currentValue === opt.value
        select.append(option)
      }
      return select
    }

    const input = doc.createElement('input')
    input.className = 'filter-builder-input'
    input.type = type === 'number' ? 'number' : type === 'date' ? 'date' : 'text'
    input.dataset.fbRuleId = rule.id
    input.dataset.fbRole = role
    input.setAttribute('aria-label', ariaLabel)
    input.placeholder = field?.placeholder ?? ariaLabel
    input.value = currentValue
    input.disabled = this.state.disabled
    input.readOnly = this.state.readOnly
    return input
  }
}
