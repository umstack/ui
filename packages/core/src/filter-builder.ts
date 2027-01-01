import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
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
  uniqueFilterIds,
  validateFilterGroup,
} from './filter-model.js'
import type {
  FilterCombinator,
  FilterFieldDefinition,
  FilterGroup,
  FilterNode,
  FilterOperator,
  FilterRule,
  FilterRulePatch,
} from './filter-model.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import type { ValidationBehavior } from './types.js'

export interface FilterBuilderLabels {
  field: string
  combinator: string
  /** Name of one condition for screen readers. `position` is its number, such as `2` or `2.1` in a nested group. */
  rule: (position: string) => string
  /** Name of one nested group for screen readers. */
  group: (position: string) => string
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
  /** Maximum nesting depth of groups (root is depth 1). Defaults to `3`, and is never more than `12`. */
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
  /** Texts of the page's locale provider. `labels` and the text props win over it. */
  i18n?: I18nContextValue
}

export interface FilterBuilderView {
  group: FilterGroup
  serialized: string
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

const filterBuilderLabels = /* @__PURE__ */ labelTable<FilterBuilderLabels>(({ t }) => ({
  field: t('filterBuilder.field', 'Filters'),
  combinator: t('filterBuilder.combinator', 'Match mode'),
  rule: position => t('filterBuilder.rule', 'Condition {position}', { position }),
  group: position => t('filterBuilder.group', 'Group {position}', { position }),
  matchAll: t('filterBuilder.matchAll', 'Match all (AND)'),
  matchAny: t('filterBuilder.matchAny', 'Match any (OR)'),
  selectField: t('filterBuilder.selectField', 'Field'),
  selectOperator: t('filterBuilder.selectOperator', 'Condition'),
  value: t('filterBuilder.value', 'Value'),
  valueFrom: t('filterBuilder.valueFrom', 'From'),
  valueTo: t('filterBuilder.valueTo', 'To'),
  booleanTrue: t('filterBuilder.booleanTrue', 'Yes'),
  booleanFalse: t('filterBuilder.booleanFalse', 'No'),
  addRule: t('filterBuilder.addRule', 'Add condition'),
  addGroup: t('filterBuilder.addGroup', 'Add group'),
  removeRule: t('filterBuilder.removeRule', 'Remove condition'),
  removeGroup: t('filterBuilder.removeGroup', 'Remove group'),
  clear: t('filterBuilder.clear', 'Clear all'),
  empty: t('filterBuilder.empty', 'No conditions yet.'),
  required: t('filterBuilder.required', 'Add at least one complete condition.'),
  invalid: t('filterBuilder.invalid', 'Complete all filter conditions.'),
  ruleAdded: t('filterBuilder.ruleAdded', 'Condition added.'),
  ruleRemoved: t('filterBuilder.ruleRemoved', 'Condition removed.'),
  groupAdded: t('filterBuilder.groupAdded', 'Filter group added.'),
  groupRemoved: t('filterBuilder.groupRemoved', 'Filter group removed.'),
  cleared: t('filterBuilder.cleared', 'All conditions cleared.'),
  operators: {
    equals: t('filterBuilder.equals', 'equals'),
    notEquals: t('filterBuilder.notEquals', 'does not equal'),
    contains: t('filterBuilder.contains', 'contains'),
    notContains: t('filterBuilder.notContains', 'does not contain'),
    startsWith: t('filterBuilder.startsWith', 'starts with'),
    endsWith: t('filterBuilder.endsWith', 'ends with'),
    gt: t('filterBuilder.gt', 'greater than'),
    gte: t('filterBuilder.gte', 'at least'),
    lt: t('filterBuilder.lt', 'less than'),
    lte: t('filterBuilder.lte', 'at most'),
    between: t('filterBuilder.between', 'between'),
    in: t('filterBuilder.in', 'is one of'),
    isEmpty: t('filterBuilder.isEmpty', 'is empty'),
    isNotEmpty: t('filterBuilder.isNotEmpty', 'is not empty'),
  },
}))

function initialGroup(defaultValue?: FilterGroup): FilterGroup {
  return defaultValue ? uniqueFilterIds(cloneFilterNode(defaultValue) as FilterGroup) : createFilterGroup('and', [], 'grp-root')
}

/** Shared state machine for FilterBuilder across all seven adapters. */
export class FilterBuilderState {
  noValidate = false
  private readonly id: string
  private options: FilterBuilderOptions
  private internalGroup: FilterGroup
  private touched = false
  private status = ''
  private owned: { value: FilterGroup; group: FilterGroup } | undefined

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
  get errorId(): string { return `${this.id}-error` }
  get group(): FilterGroup {
    const { value } = this.options
    if (!value) return this.internalGroup
    // Two nodes with one id could not be told apart. A filter built by hand can have them.
    if (this.owned?.value !== value) this.owned = { value, group: uniqueFilterIds(value) }
    return this.owned.group
  }

  get labels(): FilterBuilderLabels {
    const texts = filterBuilderLabels(undefined, this.options.i18n)
    const custom = this.options.labels
    return custom ? { ...texts, ...custom, operators: { ...texts.operators, ...custom.operators } } : texts
  }

  sync(options: FilterBuilderOptions): void {
    this.options = options
  }

  /** Replaces the value without a request to the owner. Has no effect on a controlled `value`. */
  setValue(value: FilterGroup | undefined): void {
    this.internalGroup = initialGroup(value)
  }

  private commit(next: FilterGroup, announcement?: string): FilterGroup {
    if (this.options.value === undefined) this.internalGroup = next
    // A live region stays silent when its text does not change.
    if (announcement !== undefined) this.status = announcement === this.status ? `${announcement}\u00a0` : announcement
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
    const issues = this.locked ? [] : validateFilterGroup(group, this.fields)
    const behavior: ValidationBehavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')

    // As with native controls, a field that nobody can edit is not checked.
    const validationError = this.locked ? ''
      : this.options.required && ruleCount === 0 ? labels.required
        : issues.length ? labels.invalid : ''

    const externalError = this.options.errorMessage ?? ''
    const error = externalError || (this.touched ? validationError : '')
    const customValidity = behavior === 'native' ? (externalError || validationError) : ''

    const labelId = this.options.label ? `${this.id}-label` : undefined
    const groupLabelledby = mergeAriaIds(this.options.ariaLabelledby, labelId)
    const groupLabel = groupLabelledby ? undefined : (this.options.ariaLabel ?? labels.field)
    const describedBy = mergeAriaIds(
      this.options.ariaDescribedby,
      this.options.description ? `${this.id}-description` : undefined,
      error ? this.errorId : undefined,
    )

    return {
      group,
      serialized: serializeFilterGroup(group),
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

type ValueRole = 'value' | 'value-to' | 'values'

/** Creates an element. `key` identifies it among its siblings, so that `morph` can keep it between renders. */
function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  key: string,
  attributes: Record<string, string | boolean | undefined>,
  ...children: (Element | string | false)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  node.dataset.fbKey = key
  for (const [name, value] of Object.entries(attributes)) {
    if (value !== undefined && value !== false) node.setAttribute(name, value === true ? '' : value)
  }
  node.append(...children.filter(child => child !== false))
  return node
}

/** Turns `current` into `next` and keeps the elements that both have, with their focus, caret and open pickers. */
function morph(current: Element, next: Element): void {
  for (const name of current.getAttributeNames()) if (!next.hasAttribute(name)) current.removeAttribute(name)
  for (const { name, value } of next.attributes) if (current.getAttribute(name) !== value) current.setAttribute(name, value)
  if (!next.firstElementChild) {
    if (current.firstElementChild || current.textContent !== next.textContent) current.textContent = next.textContent
    return
  }
  const keyOf = (node: Element) => `${node.localName} ${(node as HTMLElement).dataset.fbKey}`
  const wanted = [...next.children]
  const wantedKeys = new Set(wanted.map(keyOf))
  const existing = new Map<string, Element>()
  // Removing first means that a kept element does not move, because a moved element loses focus.
  for (const child of [...current.children]) {
    if (wantedKeys.has(keyOf(child))) existing.set(keyOf(child), child)
    else child.remove()
  }
  let cursor = current.firstElementChild
  for (const child of wanted) {
    const kept = existing.get(keyOf(child))
    if (kept) morph(kept, child)
    if (kept && kept === cursor) cursor = cursor.nextElementSibling
    else current.insertBefore(kept ?? child, cursor)
  }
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
  private rendered = ''
  private composing = false
  /** What to focus once the owner has accepted the change. */
  private pendingFocus: string | undefined

  constructor(root: HTMLElement, state: FilterBuilderState, binding: FilterBuilderBinding) {
    this.root = root
    this.state = state
    this.binding = binding
  }

  connect(): void {
    if (this.events) return
    this.events = new AbortController()
    const { signal } = this.events
    const { root, state } = this
    const refresh = () => {
      this.sync()
      this.binding.render()
    }

    root.addEventListener('click', event => {
      const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button[data-fb-action]') : null
      if (!button) return
      const { fbAction: action, fbId: id = '' } = button.dataset
      if (action === 'combinator') {
        this.notify(state.setCombinator(id, button.dataset.fbCombinator as FilterCombinator))
      } else if (action === 'add-rule' || action === 'add-group') {
        const result = action === 'add-rule' ? state.addRule(id) : state.addGroup(id)
        this.notify(result?.group, result?.ruleId && this.ruleSelector(result.ruleId, 'field'))
      } else if (action === 'clear') {
        this.notify(state.clearAll(), this.actionSelector('add-rule', state.group.id))
      } else {
        const focus = this.focusAfterRemoving(id)
        this.notify(state.removeNode(id, action === 'remove-group' ? 'group' : 'rule'), focus)
      }
    }, { signal })

    root.addEventListener('change', event => {
      const target = event.target
      if (!(target instanceof HTMLSelectElement || target instanceof HTMLInputElement && target.type === 'checkbox')) return
      const { fbRuleId: ruleId, fbRole: role } = target.dataset
      if (!ruleId) return
      if (role === 'field') this.notify(state.updateRule(ruleId, { field: target.value }))
      else if (role === 'operator') this.notify(state.updateRule(ruleId, { operator: target.value as FilterOperator }))
      else if (role === 'value') this.notify(state.updateRule(ruleId, { value: target.value }))
      else if (role === 'values') {
        const boxes = root.querySelectorAll<HTMLInputElement>(this.ruleSelector(ruleId, 'values'))
        this.notify(state.updateRule(ruleId, { values: Array.from(boxes).filter(box => box.checked).map(box => box.value) }))
      }
    }, { signal })

    root.addEventListener('input', event => {
      const target = event.target
      if (!(target instanceof HTMLInputElement) || target.type === 'checkbox') return
      const { fbRuleId: ruleId, fbRole: role } = target.dataset
      if (!ruleId) return
      const next = state.updateRule(ruleId, role === 'value-to' ? { valueTo: target.value } : { value: target.value })
      if (!next) return
      this.pendingFocus = undefined
      this.syncHidden()
      this.binding.onValueChange(next)
      // The next render writes the owner's value. Writing the old one before it would move the caret.
      this.binding.render()
    }, { signal })
    root.addEventListener('compositionstart', () => { this.composing = true }, { signal })
    root.addEventListener('compositionend', () => {
      this.composing = false
      this.binding.render()
    }, { signal })

    // The browser focuses the form input when it rejects it. Nothing can be edited there.
    root.addEventListener('focusin', event => {
      if (event.target instanceof HTMLElement && event.target.classList.contains('filter-builder-value')) this.focusTarget()?.focus()
    }, { signal })

    const validate = () => {
      state.showValidation()
      refresh()
    }
    root.closest('form')?.addEventListener('submit', validate, { signal })
    connectFieldLifecycle(root, signal, {
      leave: validate,
      invalid: validate,
      reset: () => {
        state.reset()
        refresh()
      },
      noValidateChange: noValidate => {
        if (state.noValidate === noValidate) return
        state.noValidate = noValidate
        refresh()
      },
    })

    this.sync()
  }

  disconnect(): void {
    this.events?.abort()
    this.events = undefined
    this.composing = false
    this.pendingFocus = undefined
  }

  /** Shows the current state. Adapters call it after every render. */
  sync(): void {
    const { view } = this.state
    this.syncHidden()
    const body = this.root.querySelector<HTMLElement>('.filter-builder-body')
    if (!body) return
    const invalid = view.error ? new Set(validateFilterGroup(view.group, this.state.fields).map(issue => issue.nodeId)) : new Set<string>()
    const key = this.renderKey(invalid)
    if (key !== this.rendered || !body.firstElementChild) {
      this.rendered = key
      const next = body.cloneNode() as HTMLElement
      next.append(this.renderGroup(view.group, '', invalid))
      morph(body, next)
    }
    this.syncValues(body)

    const focus = this.pendingFocus && body.querySelector<HTMLElement>(this.pendingFocus)
    if (!focus) return
    this.pendingFocus = undefined
    const { activeElement } = this.root.ownerDocument
    // An owner may accept the change late, when the user is already somewhere else.
    if (!activeElement || activeElement === this.root.ownerDocument.body || this.root.contains(activeElement)) focus.focus()
  }

  private notify(next: FilterGroup | undefined, focus?: string): void {
    this.pendingFocus = undefined
    if (!next) return
    this.pendingFocus = focus
    this.syncHidden()
    this.binding.onValueChange(next)
    this.sync()
    this.binding.render()
  }

  private syncHidden(): void {
    const { view } = this.state
    const hidden = this.root.querySelector<HTMLInputElement>('.filter-builder-value')
    if (!hidden) return
    if (hidden.value !== view.serialized) hidden.value = view.serialized
    hidden.setCustomValidity(view.customValidity)
  }

  private ruleSelector(ruleId: string, role: 'field' | ValueRole): string {
    return `[data-fb-rule-id="${CSS.escape(ruleId)}"][data-fb-role="${role}"]`
  }

  private actionSelector(action: string, id: string): string {
    return `[data-fb-action="${action}"][data-fb-id="${CSS.escape(id)}"]`
  }

  /** The control that takes over the focus of a removed node: its neighbour's, or the group's when it was alone. */
  private focusAfterRemoving(id: string): string | undefined {
    const find = (group: FilterGroup): string | undefined => {
      const index = group.items.findIndex(item => item.id === id)
      if (index < 0) {
        for (const item of group.items) {
          const found = item.kind === 'group' ? find(item) : undefined
          if (found) return found
        }
        return undefined
      }
      const neighbour = group.items[index + 1] ?? group.items[index - 1]
      return neighbour ? this.actionSelector(`remove-${neighbour.kind}`, neighbour.id) : this.actionSelector('add-rule', group.id)
    }
    return find(this.state.group)
  }

  /** Where the user continues after a failed submit. */
  private focusTarget(): HTMLElement | null {
    return this.root.querySelector('.filter-builder-body [aria-invalid="true"]')
      ?? this.root.querySelector('.filter-builder-body [data-fb-action="add-rule"]')
  }

  /** Everything that the markup depends on, without the text that the user is typing. */
  private renderKey(invalid: ReadonlySet<string>): string {
    const { group, labels, fields, locked, disabled, allowGroups, maxDepth } = this.state
    const shape = (node: FilterNode): unknown => node.kind === 'group'
      ? [node.id, node.combinator, ...node.items.map(shape)]
      : [node.id, node.field, node.operator, invalid.has(node.id), node.values, this.choices(node) && node.value]
    return JSON.stringify([shape(group), labels, labels.rule('1'), labels.group('1'), fields, locked, disabled, allowGroups, maxDepth])
  }

  private syncValues(body: HTMLElement): void {
    const rules = new Map<string, FilterRule>()
    const collect = (group: FilterGroup) => {
      for (const node of group.items) {
        if (node.kind === 'group') collect(node)
        else rules.set(node.id, node)
      }
    }
    collect(this.state.group)
    const focused = this.root.ownerDocument.activeElement
    for (const control of body.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-fb-rule-id]')) {
      const rule = rules.get(control.dataset.fbRuleId!)
      const role = control.dataset.fbRole as 'field' | 'operator' | ValueRole
      if (!rule) continue
      if (role === 'values') {
        (control as HTMLInputElement).checked = !!rule.values?.includes(control.value)
        continue
      }
      const value = (role === 'value-to' ? rule.valueTo : rule[role]) ?? ''
      if (control.value === value || control === focused && this.composing) continue
      const caret = control === focused && control instanceof HTMLInputElement ? control.selectionStart : null
      control.value = value
      if (caret !== null) (control as HTMLInputElement).setSelectionRange(caret, caret)
    }
  }

  private renderGroup(group: FilterGroup, position: string, invalid: ReadonlySet<string>): HTMLElement {
    const { labels, locked, fields } = this.state
    const isRoot = !position
    const depth = isRoot ? 1 : position.split('.').length + 1
    const action = (name: string, className: string, text: string, disabled = false) => element('button', name, {
      type: 'button', class: `filter-builder-action ${className}`, 'data-fb-action': name, 'data-fb-id': group.id, disabled,
    }, text)
    const modes = (['and', 'or'] as const).map(mode => element('button', mode, {
      type: 'button',
      class: 'filter-builder-combinator-btn',
      'data-fb-action': 'combinator',
      'data-fb-id': group.id,
      'data-fb-combinator': mode,
      'aria-pressed': String(group.combinator === mode),
      disabled: locked,
    }, mode === 'and' ? labels.matchAll : labels.matchAny))

    return element('div', group.id, {
      class: 'filter-builder-group',
      'data-depth': String(depth),
      'data-combinator': group.combinator,
      role: isRoot ? undefined : 'group',
      'aria-label': isRoot ? undefined : labels.group(position),
    },
      element('div', 'header', { class: 'filter-builder-group-header' },
        element('div', 'combinator', { class: 'filter-builder-combinator', role: 'group', 'aria-label': labels.combinator }, ...modes),
        !locked && (isRoot ? group.items.length > 0 : true) && element('div', 'actions', { class: 'filter-builder-group-actions' },
          isRoot ? action('clear', 'filter-builder-clear', labels.clear) : action('remove-group', 'filter-builder-remove', labels.removeGroup),
        ),
      ),
      element('div', 'items', { class: 'filter-builder-items' },
        ...(group.items.length
          ? group.items.map((node, index) => {
              const nested = `${position && `${position}.`}${index + 1}`
              return node.kind === 'group' ? this.renderGroup(node, nested, invalid) : this.renderRule(node, nested, invalid.has(node.id))
            })
          : [element('p', '', { class: 'filter-builder-empty' }, labels.empty)]),
      ),
      element('div', 'footer', { class: 'filter-builder-group-footer' },
        action('add-rule', 'filter-builder-add-rule', labels.addRule, locked || !fields.length),
        this.state.allowGroups && depth < this.state.maxDepth
          && action('add-group', 'filter-builder-add-group', labels.addGroup, locked || !fields.length),
      ),
    )
  }

  private renderRule(rule: FilterRule, position: string, invalid: boolean): HTMLElement {
    const { labels, locked, fields } = this.state
    const field = fields.find(item => item.name === rule.field)
    const slots = operatorValueCount(rule.operator)
    const problem = { 'aria-invalid': invalid ? 'true' : undefined, 'aria-describedby': invalid ? this.state.errorId : undefined }
    const operators = operatorsForField(field)
    // The choice itself is wrong only when the owner no longer offers it.
    const known = { field: !!field, operator: operators.includes(rule.operator) }
    return element('div', rule.id, { class: 'filter-builder-rule', role: 'group', 'aria-label': labels.rule(position), 'data-rule-id': rule.id },
      this.renderSelect(rule, 'field', labels.selectField, fields.map(item => [item.name, item.label]), rule.field, !known.field ? problem : {}),
      this.renderSelect(rule, 'operator', labels.selectOperator, operators.map(item => [item, labels.operators[item]]), rule.operator,
        known.field && !known.operator ? problem : {}, labels.operators[rule.operator]),
      slots > 0 && this.renderValue(rule, field, 'value', slots === 2 ? labels.valueFrom : labels.value, known.field && known.operator ? problem : {}),
      slots === 2 && this.renderValue(rule, field, 'value-to', labels.valueTo, known.field && known.operator ? problem : {}),
      element('button', 'remove', {
        type: 'button',
        class: 'filter-builder-remove-rule',
        'data-fb-action': 'remove-rule',
        'data-fb-id': rule.id,
        'aria-label': labels.removeRule,
        disabled: locked,
      }, '×'),
    )
  }

  /** Fixed choices for the value of a rule, or `undefined` when the user types it. */
  private choices(rule: FilterRule): [value: string, label: string][] | undefined {
    const { labels, fields } = this.state
    const field = fields.find(item => item.name === rule.field)
    if (field?.type === 'boolean') return [['true', labels.booleanTrue], ['false', labels.booleanFalse]]
    if (rule.operator === 'in' || field?.type === 'select' && field.options?.length) return field?.options?.map(item => [item.value, item.label]) ?? []
    return undefined
  }

  /** A native select. A value that is not among the choices stays visible and selected, so it is not replaced silently. */
  private renderSelect(
    rule: FilterRule,
    role: 'field' | 'operator' | 'value' | 'value-to',
    label: string,
    choices: readonly (readonly [value: string, label: string])[],
    current: string,
    attributes: Record<string, string | undefined>,
    currentLabel = current,
  ): HTMLElement {
    const shown = choices.some(([value]) => value === current) ? choices : [[current, currentLabel] as const, ...choices]
    return element('select', role, {
      class: `filter-builder-select filter-builder-${role === 'field' || role === 'operator' ? role : 'input'}`,
      'data-fb-rule-id': rule.id,
      'data-fb-role': role,
      'aria-label': label,
      disabled: this.state.locked,
      ...attributes,
    }, ...shown.map(([value, text]) => element('option', value, { value }, text)))
  }

  private renderValue(
    rule: FilterRule,
    field: FilterFieldDefinition | undefined,
    role: 'value' | 'value-to',
    label: string,
    attributes: Record<string, string | undefined>,
  ): HTMLElement {
    const choices = this.choices(rule)
    if (choices && rule.operator === 'in') {
      const extra = (rule.values ?? []).filter(item => !choices.some(([value]) => value === item)).map(item => [item, item] as const)
      return element('div', 'values', { class: 'filter-builder-values', role: 'group', 'aria-label': label },
        ...[...extra, ...choices].map(([value, text], index) => element('label', value, { class: 'filter-builder-choice' },
          element('input', 'box', {
            type: 'checkbox', value, 'data-fb-rule-id': rule.id, 'data-fb-role': 'values', disabled: this.state.locked, ...(index ? {} : attributes),
          }),
          element('span', 'text', {}, text),
        )),
      )
    }
    if (choices) return this.renderSelect(rule, role, label, choices, (role === 'value' ? rule.value : rule.valueTo) ?? '', attributes)
    const type = field?.type === 'number' || field?.type === 'date' ? field.type : 'text'
    return element('input', `${role} ${type}`, {
      class: 'filter-builder-input',
      type,
      // Without it, the browser accepts only whole numbers.
      step: type === 'number' ? 'any' : undefined,
      'data-fb-rule-id': rule.id,
      'data-fb-role': role,
      'aria-label': label,
      placeholder: field?.placeholder ?? label,
      disabled: this.state.disabled,
      readonly: this.state.readOnly,
      ...attributes,
    })
  }
}
