import { createFilterGroup, FilterBuilderController, FilterBuilderState, parseFilterGroup } from '@umstack/core'
import type { FilterBuilderOptions, FilterFieldDefinition, FilterGroup, ValidationBehavior } from '@umstack/core'
import '@umstack/core/css/filter-builder'
import { createElement } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export {
  addFilterGroup,
  addFilterRule,
  countFilterRules,
  createFilterGroup,
  createFilterPredicate,
  createFilterRule,
  evaluateFilterGroup,
  formatFilterSummary,
  parseFilterGroup,
  removeFilterNode,
  serializeFilterGroup,
  updateFilterCombinator,
  updateFilterRule,
  validateFilterGroup,
} from '@umstack/core'
export type {
  FilterBuilderLabels,
  FilterBuilderOptions,
  FilterCombinator,
  FilterFieldDefinition,
  FilterFieldOption,
  FilterFieldType,
  FilterGroup,
  FilterNode,
  FilterOperator,
  FilterRule,
} from '@umstack/core'

let uid = 0

function parseFieldsAttr(raw: string | null): FilterFieldDefinition[] {
  if (!raw?.trim()) return []
  try {
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed) ? (parsed as FilterFieldDefinition[]) : []
  } catch {
    return []
  }
}

/** Visual AND/OR filter builder custom element backed by the shared filter model. Fires `um-value-change`. */
export class UmFilterBuilder extends HTMLElement {
  static observedAttributes = [
    'fields', 'default-value', 'max-depth', 'allow-groups', 'name', 'label', 'description',
    'error-message', 'required', 'disabled', 'readonly', 'validation-behavior',
    'aria-label', 'aria-labelledby', 'aria-describedby',
  ]

  private readonly builderId: string
  private state: FilterBuilderState | undefined
  private controller: FilterBuilderController | undefined
  private root: HTMLDivElement | undefined
  private fieldList: readonly FilterFieldDefinition[] | undefined
  private initialValue: FilterGroup | undefined
  private initialDefaultValue: FilterGroup | undefined
  /** Like a native field, the filter follows its default until someone edits it or assigns a value. */
  private followsDefault = true
  private stopI18n: (() => void) | undefined
  private customLabels: FilterBuilderOptions['labels']

  constructor() {
    super()
    uid += 1
    this.builderId = `um-fb-${uid}`
  }

  get fields(): readonly FilterFieldDefinition[] { return this.fieldList ?? parseFieldsAttr(this.getAttribute('fields')) }
  set fields(next: readonly FilterFieldDefinition[]) {
    this.fieldList = next
    this.syncView()
  }

  /** Current filter. Assigning one replaces the user's edits and fires no event. */
  get value(): FilterGroup { return this.state?.group ?? this.initialValue ?? this.defaultValue ?? createFilterGroup('and', [], 'grp-root') }
  set value(next: FilterGroup | undefined) {
    this.initialValue ??= next
    this.followsDefault = false
    this.state?.setValue(next)
    this.syncView()
  }

  get defaultValue(): FilterGroup | undefined { return this.initialDefaultValue ?? parseFilterGroup(this.getAttribute('default-value') ?? '') }
  set defaultValue(next: FilterGroup | undefined) {
    this.initialDefaultValue = next
    this.applyDefault()
    this.syncView()
  }

  get labels(): FilterBuilderOptions['labels'] { return this.customLabels }
  set labels(next: FilterBuilderOptions['labels']) {
    this.customLabels = next
    this.syncView()
  }

  private options(): FilterBuilderOptions {
    const rawBehavior = this.getAttribute('validation-behavior')
    const validationBehavior: ValidationBehavior | undefined = rawBehavior === 'aria' || rawBehavior === 'native' ? rawBehavior : undefined
    const maxDepthAttr = this.getAttribute('max-depth')
    return {
      fields: this.fields,
      defaultValue: this.defaultValue ?? this.initialValue,
      maxDepth: maxDepthAttr ? Number(maxDepthAttr) || undefined : undefined,
      allowGroups: this.getAttribute('allow-groups') !== 'false',
      required: this.hasAttribute('required'),
      disabled: this.hasAttribute('disabled'),
      readOnly: this.hasAttribute('readonly'),
      label: this.getAttribute('label') ?? undefined,
      ariaLabel: this.getAttribute('aria-label') ?? undefined,
      ariaLabelledby: this.getAttribute('aria-labelledby') ?? undefined,
      ariaDescribedby: this.getAttribute('aria-describedby') ?? undefined,
      description: this.getAttribute('description') ?? undefined,
      errorMessage: this.getAttribute('error-message') ?? undefined,
      validationBehavior,
      labels: this.customLabels,
      i18n: getElementI18n(this),
    }
  }

  connectedCallback(): void {
    if (!this.root) {
      for (const name of ['fields', 'value', 'defaultValue', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete (this as unknown as Record<string, unknown>)[name]
        Object.assign(this, { [name]: own.value })
      }
      this.state = new FilterBuilderState(this.builderId, this.options())
      if (this.initialValue) this.state.setValue(this.initialValue)
      const root = this.ownerDocument.createElement('div')
      root.className = 'filter-builder'
      root.setAttribute('role', 'group')
      root.append(
        createElement('span', { id: `${this.builderId}-label`, class: 'filter-builder-label', hidden: '' }),
        createElement('div', { class: 'filter-builder-body' }),
        createElement('input', { type: 'text', class: 'filter-builder-value', tabindex: '-1', 'aria-hidden': 'true', autocomplete: 'off' }),
        createElement('p', { id: `${this.builderId}-description`, class: 'filter-builder-description', hidden: '' }),
        createElement('p', { id: `${this.builderId}-error`, class: 'filter-builder-error', 'aria-live': 'polite', hidden: '' }),
        createElement('p', { class: 'filter-builder-status', role: 'status' }),
      )
      this.root = root
      this.append(root)
      this.controller = new FilterBuilderController(root, this.state, {
        onValueChange: group => {
          this.followsDefault = false
          this.dispatchEvent(new CustomEvent('um-value-change', { detail: { value: group }, bubbles: true, composed: true }))
        },
        render: () => {
          this.patch()
          this.controller?.sync()
        },
      })
    }
    this.patch()
    this.controller?.connect()
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.syncView())
  }

  disconnectedCallback(): void {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.controller?.disconnect()
  }

  attributeChangedCallback(name: string): void {
    if (name === 'default-value') this.applyDefault()
    this.syncView()
  }

  private applyDefault(): void {
    if (this.followsDefault) this.state?.setValue(this.defaultValue)
  }

  private syncView(): void {
    if (!this.state || !this.root) return
    this.state.sync(this.options())
    this.patch()
    this.controller?.sync()
  }

  private patch(): void {
    if (!this.root || !this.state) return
    const { view } = this.state
    const root = this.root
    const setAttr = (el: Element, name: string, val: string | undefined) => {
      if (val === undefined) el.removeAttribute(name)
      else el.setAttribute(name, val)
    }

    setAttr(root, 'aria-label', view.groupLabel)
    setAttr(root, 'aria-labelledby', view.groupLabelledby)
    setAttr(root, 'aria-describedby', view.describedBy)
    setAttr(root, 'data-disabled', this.hasAttribute('disabled') ? 'true' : undefined)
    setAttr(root, 'data-required', this.hasAttribute('required') ? 'true' : undefined)
    setAttr(root, 'data-invalid', view.error ? 'true' : undefined)

    const labelEl = root.querySelector<HTMLElement>('.filter-builder-label')!
    const labelText = this.getAttribute('label') ?? ''
    labelEl.hidden = !labelText
    labelEl.textContent = labelText

    const hidden = root.querySelector<HTMLInputElement>('.filter-builder-value')!
    const nameAttr = this.getAttribute('name')
    if (nameAttr) hidden.name = nameAttr
    else hidden.removeAttribute('name')
    hidden.disabled = this.hasAttribute('disabled')
    hidden.required = view.behavior === 'native' && this.hasAttribute('required')
    if (hidden.value !== view.serialized) hidden.value = view.serialized

    const descEl = root.querySelector<HTMLElement>('.filter-builder-description')!
    const descText = this.getAttribute('description') ?? ''
    descEl.hidden = !descText
    descEl.textContent = descText

    const errorEl = root.querySelector<HTMLElement>('.filter-builder-error')!
    errorEl.hidden = !view.error
    errorEl.textContent = view.error

    const statusEl = root.querySelector<HTMLElement>('.filter-builder-status')!
    statusEl.textContent = view.status
  }
}
