import type { Size } from './types.js'

export interface SettingsListItem {
  id: string
  label: string
  description?: string
  value?: string
  checkedValue?: string
  uncheckedValue?: string
  checked?: boolean
  disabled?: boolean
  readOnly?: boolean
  name?: string
  formValue?: string
  kind?: 'switch' | 'value'
}

export interface SettingsListOptions {
  items: readonly SettingsListItem[]
  values?: Readonly<Record<string, boolean>>
  defaultValues?: Readonly<Record<string, boolean>>
  title?: string
  description?: string
  ariaLabel?: string
  divided?: boolean
  variant?: 'plain' | 'card'
  size?: Size
  disabled?: boolean
  readOnly?: boolean
  disableAnimation?: boolean
  onItemChange?: (id: string, checked: boolean, values: Record<string, boolean>) => void
  onValuesChange?: (values: Record<string, boolean>) => void
}

/** Build the resolved boolean map for all switch items in the list. */
export function resolveSettingsValues(
  items: readonly SettingsListItem[],
  values?: Readonly<Record<string, boolean>>,
  defaultValues?: Readonly<Record<string, boolean>>,
): Record<string, boolean> {
  const result: Record<string, boolean> = {}
  for (const item of items) {
    if (item.kind === 'value') continue
    if (values && Object.prototype.hasOwnProperty.call(values, item.id)) {
      result[item.id] = Boolean(values[item.id])
    } else if (defaultValues && Object.prototype.hasOwnProperty.call(defaultValues, item.id)) {
      result[item.id] = Boolean(defaultValues[item.id])
    } else {
      result[item.id] = Boolean(item.checked)
    }
  }
  return result
}

/** Determine the display value shown beside the switch in a settings row. */
export function resolveSettingsDisplayValue(item: SettingsListItem, checked: boolean): string {
  if (item.value !== undefined) return item.value
  if (item.kind === 'value') return ''
  return checked ? (item.checkedValue ?? '') : (item.uncheckedValue ?? '')
}

/** Immutably toggle a switch item, honoring list- and row-level disabled/readOnly guards. */
export function toggleSettingsItem(
  items: readonly SettingsListItem[],
  current: Readonly<Record<string, boolean>>,
  id: string,
  guards: { disabled?: boolean; readOnly?: boolean } = {},
): { changed: boolean; checked: boolean; next: Record<string, boolean> } {
  const item = items.find(entry => entry.id === id)
  if (!item || item.kind === 'value' || guards.disabled || item.disabled || guards.readOnly || item.readOnly) {
    const existing = Boolean(current[id])
    return { changed: false, checked: existing, next: { ...current } }
  }
  const checked = !current[id]
  return { changed: true, checked, next: { ...current, [id]: checked } }
}

let settingsListIdCounter = 0

interface RowElements {
  li: HTMLLIElement
  labelEl: HTMLSpanElement
  descEl: HTMLSpanElement
  trailing: HTMLDivElement
  valueEl: HTMLSpanElement
  controlLabel: HTMLLabelElement
  input: HTMLInputElement
  track: HTMLSpanElement
  thumb: HTMLSpanElement
}

/**
 * Shared DOM controller for SettingsList across all adapters.
 * Renders semantic list rows with visible values and native `<input type="checkbox" role="switch">`
 * controls, supporting form submission, form reset, read-only guards, and controlled/uncontrolled state.
 */
export class SettingsListController {
  private readonly root: HTMLElement
  private readonly getOptions: () => SettingsListOptions
  private readonly instanceId = `um-settings-list-${++settingsListIdCounter}`
  private readonly headerEl = document.createElement('div')
  private readonly titleEl = document.createElement('h3')
  private readonly descEl = document.createElement('p')
  private readonly listEl = document.createElement('ul')
  private readonly rows = new Map<string, RowElements>()
  private uncontrolled: Record<string, boolean> = {}
  private initialDefaults: Record<string, boolean> = {}
  private initialized = false
  private connected = false
  private form: HTMLFormElement | null = null

  constructor(root: HTMLElement, getOptions: () => SettingsListOptions) {
    this.root = root
    this.getOptions = getOptions

    this.headerEl.className = 'settings-list-header'
    this.titleEl.className = 'settings-list-title'
    this.titleEl.id = `${this.instanceId}-title`
    this.descEl.className = 'settings-list-description'
    this.descEl.id = `${this.instanceId}-desc`
    this.headerEl.append(this.titleEl, this.descEl)

    this.listEl.className = 'settings-list-items'
    this.listEl.setAttribute('role', 'list')
  }

  private readonly onFormReset = (event: Event) => {
    const options = this.getOptions()
    if (options.values !== undefined) {
      // Controlled mode: restore DOM checkboxes to controlled values after native reset runs.
      queueMicrotask(() => {
        if (!event.defaultPrevented && this.connected) this.sync()
      })
      return
    }
    queueMicrotask(() => {
      if (event.defaultPrevented || !this.connected) return
      const latest = this.getOptions()
      this.uncontrolled = { ...this.initialDefaults }
      this.sync()
      latest.onValuesChange?.({ ...this.uncontrolled })
    })
  }

  connect() {
    if (this.connected) return
    this.connected = true
    const options = this.getOptions()
    if (!this.initialized) {
      this.initialDefaults = resolveSettingsValues(options.items, undefined, options.defaultValues)
      this.uncontrolled = { ...this.initialDefaults }
      this.initialized = true
    }
    this.root.replaceChildren(this.headerEl, this.listEl)
    this.attachForm()
    this.sync()
  }

  sync() {
    if (!this.connected) return
    this.attachForm()
    const options = this.getOptions()
    const items = options.items ?? []
    const resolved = this.currentValues(options)

    this.root.dataset.variant = options.variant === 'plain' ? 'plain' : 'card'
    this.root.dataset.size = options.size ?? 'md'
    if (options.divided !== false) this.root.dataset.divided = ''
    else delete this.root.dataset.divided
    if (options.disabled) this.root.dataset.disabled = ''
    else delete this.root.dataset.disabled
    if (options.disableAnimation) this.root.dataset.disableAnimation = ''
    else delete this.root.dataset.disableAnimation

    const hasTitle = Boolean(options.title?.trim())
    const hasDesc = Boolean(options.description?.trim())
    this.titleEl.textContent = options.title ?? ''
    this.titleEl.hidden = !hasTitle
    this.descEl.textContent = options.description ?? ''
    this.descEl.hidden = !hasDesc
    this.headerEl.hidden = !hasTitle && !hasDesc

    if (options.ariaLabel) {
      this.root.setAttribute('aria-label', options.ariaLabel)
      this.root.removeAttribute('aria-labelledby')
    } else if (hasTitle) {
      this.root.removeAttribute('aria-label')
      this.root.setAttribute('aria-labelledby', this.titleEl.id)
    } else {
      this.root.removeAttribute('aria-label')
      this.root.removeAttribute('aria-labelledby')
    }
    if (hasDesc) this.root.setAttribute('aria-describedby', this.descEl.id)
    else this.root.removeAttribute('aria-describedby')

    this.syncRows(items, resolved, options)
  }

  disconnect() {
    this.connected = false
    this.detachForm()
    this.rows.clear()
    this.listEl.replaceChildren()
    this.root.replaceChildren()
  }

  private currentValues(options: SettingsListOptions): Record<string, boolean> {
    if (options.values !== undefined) {
      return resolveSettingsValues(options.items, options.values, options.defaultValues)
    }
    // Merge any newly added items into uncontrolled state using their initial defaults.
    for (const item of options.items) {
      if (item.kind === 'value') continue
      if (!Object.prototype.hasOwnProperty.call(this.uncontrolled, item.id)) {
        const initial = options.defaultValues && Object.prototype.hasOwnProperty.call(options.defaultValues, item.id)
          ? Boolean(options.defaultValues[item.id])
          : Boolean(item.checked)
        this.uncontrolled[item.id] = initial
        this.initialDefaults[item.id] = initial
      }
    }
    return this.uncontrolled
  }

  private syncRows(
    items: readonly SettingsListItem[],
    values: Record<string, boolean>,
    options: SettingsListOptions,
  ) {
    const activeIds = new Set<string>()
    const ordered: HTMLLIElement[] = []

    for (const item of items) {
      activeIds.add(item.id)
      let row = this.rows.get(item.id)
      if (!row) {
        row = this.createRow(item.id)
        this.rows.set(item.id, row)
      }

      const isSwitch = item.kind !== 'value'
      const checked = Boolean(values[item.id])
      const isDisabled = Boolean(options.disabled || item.disabled)
      const isReadOnly = Boolean(options.readOnly || item.readOnly)
      const displayValue = resolveSettingsDisplayValue(item, checked)

      row.labelEl.textContent = item.label
      row.descEl.textContent = item.description ?? ''
      row.descEl.hidden = !item.description
      row.valueEl.textContent = displayValue
      row.valueEl.hidden = !displayValue

      row.li.dataset.itemId = item.id
      if (isDisabled) row.li.dataset.disabled = ''
      else delete row.li.dataset.disabled
      if (isReadOnly) row.li.dataset.readonly = ''
      else delete row.li.dataset.readonly

      if (isSwitch) {
        if (!row.controlLabel.isConnected) row.trailing.append(row.controlLabel)
        row.controlLabel.hidden = false
        row.input.checked = checked
        row.input.defaultChecked = Boolean(this.initialDefaults[item.id])
        row.input.disabled = isDisabled
        if (item.name) row.input.name = item.name
        else row.input.removeAttribute('name')
        row.input.value = item.formValue ?? 'on'
        if (isReadOnly) row.input.setAttribute('aria-readonly', 'true')
        else row.input.removeAttribute('aria-readonly')
        row.input.setAttribute('aria-labelledby', row.labelEl.id)

        const describedBy: string[] = []
        if (item.description) describedBy.push(row.descEl.id)
        if (displayValue) describedBy.push(row.valueEl.id)
        if (describedBy.length > 0) row.input.setAttribute('aria-describedby', describedBy.join(' '))
        else row.input.removeAttribute('aria-describedby')

        if (checked) row.controlLabel.dataset.selected = ''
        else delete row.controlLabel.dataset.selected
        if (isDisabled) row.controlLabel.dataset.disabled = ''
        else delete row.controlLabel.dataset.disabled
      } else {
        row.controlLabel.remove()
      }

      ordered.push(row.li)
    }

    for (const [id, row] of this.rows) {
      if (!activeIds.has(id)) {
        row.li.remove()
        this.rows.delete(id)
      }
    }

    for (let i = 0; i < ordered.length; i++) {
      const desired = ordered[i]!
      const current = this.listEl.children[i]
      if (current !== desired) {
        this.listEl.insertBefore(desired, current ?? null)
      }
    }
  }

  private createRow(id: string): RowElements {
    const safeId = `${this.instanceId}-row-${id.replace(/[^a-zA-Z0-9_-]/g, '_')}`
    const li = document.createElement('li')
    li.className = 'settings-list-row'

    const info = document.createElement('div')
    info.className = 'settings-list-info'
    const labelEl = document.createElement('span')
    labelEl.className = 'settings-list-label'
    labelEl.id = `${safeId}-label`
    const descEl = document.createElement('span')
    descEl.className = 'settings-list-item-description'
    descEl.id = `${safeId}-desc`
    info.append(labelEl, descEl)

    const trailing = document.createElement('div')
    trailing.className = 'settings-list-trailing'
    const valueEl = document.createElement('span')
    valueEl.className = 'settings-list-value'
    valueEl.id = `${safeId}-value`

    const controlLabel = document.createElement('label')
    controlLabel.className = 'settings-list-switch'
    const input = document.createElement('input')
    input.type = 'checkbox'
    input.setAttribute('role', 'switch')
    input.className = 'settings-list-switch-input'
    const track = document.createElement('span')
    track.className = 'settings-list-switch-track'
    track.setAttribute('aria-hidden', 'true')
    const thumb = document.createElement('span')
    thumb.className = 'settings-list-switch-thumb'
    track.append(thumb)
    controlLabel.append(input, track)

    input.addEventListener('click', event => {
      const options = this.getOptions()
      const item = options.items.find(entry => entry.id === id)
      if (options.readOnly || item?.readOnly) {
        event.preventDefault()
      }
    })

    input.addEventListener('change', () => {
      const options = this.getOptions()
      const current = this.currentValues(options)
      const { changed, checked, next } = toggleSettingsItem(options.items, current, id, {
        disabled: options.disabled,
        readOnly: options.readOnly,
      })
      if (!changed) {
        input.checked = Boolean(current[id])
        return
      }
      if (options.values === undefined) {
        this.uncontrolled = next
        this.sync()
      } else {
        // Controlled: wait for owner to update values; revert DOM until prop updates.
        input.checked = Boolean(current[id])
      }
      options.onItemChange?.(id, checked, next)
      options.onValuesChange?.(next)
    })

    trailing.append(valueEl, controlLabel)
    li.append(info, trailing)
    return { li, labelEl, descEl, trailing, valueEl, controlLabel, input, track, thumb }
  }

  private attachForm() {
    const nextForm = this.root.closest('form')
    if (nextForm === this.form) return
    this.detachForm()
    this.form = nextForm
    this.form?.addEventListener('reset', this.onFormReset)
  }

  private detachForm() {
    this.form?.removeEventListener('reset', this.onFormReset)
    this.form = null
  }
}
