import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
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
  /** Level of the title in the page outline. Defaults to 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6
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

export interface SettingsListRow {
  /** Item id, also the key of the row. */
  id: string
  isSwitch: boolean
  label: string
  description: string | undefined
  value: string
  checked: boolean
  disabled: boolean
  readOnly: boolean
  name: string | undefined
  formValue: string
  inputId: string
  descriptionId: string
  valueId: string
  describedBy: string | undefined
}

export interface SettingsListView {
  title: string | undefined
  titleId: string
  headingLevel: 2 | 3 | 4 | 5 | 6
  description: string | undefined
  descriptionId: string
  ariaLabel: string | undefined
  labelledBy: string | undefined
  describedBy: string | undefined
  variant: 'plain' | 'card'
  size: Size
  divided: boolean
  rows: SettingsListRow[]
}

export interface SettingsListChange {
  id: string
  checked: boolean
  values: Record<string, boolean>
}

/** Values and render model of a SettingsList. Every adapter renders `view` as native markup, also on the server. */
export class SettingsListState {
  readonly id: string
  private options: SettingsListOptions
  private items: SettingsListItem[] = []
  private readonly defaults = new Map<string, boolean>()
  private readonly current = new Map<string, boolean>()

  constructor(id: string, options: SettingsListOptions) {
    this.id = id
    this.options = options
    this.sync(options)
  }

  /** Values of all switches. */
  get values(): Record<string, boolean> {
    const { values, defaultValues } = this.options
    return values
      ? resolveSettingsValues(this.items, values, defaultValues)
      : resolveSettingsValues(this.items, Object.fromEntries(this.current))
  }

  sync(options: SettingsListOptions): void {
    this.options = options
    this.items = [...new Map(options.items.map(item => [item.id, item])).values()]
    // A row that appears later starts from its own default.
    for (const [id, checked] of Object.entries(resolveSettingsValues(this.items, undefined, options.defaultValues))) {
      if (this.defaults.has(id)) continue
      this.defaults.set(id, checked)
      this.current.set(id, checked)
    }
  }

  /** Requests the opposite value of one switch. A controlled list keeps its values until the owner passes new ones. */
  toggle(id: string): SettingsListChange | undefined {
    const { changed, checked, next } = toggleSettingsItem(this.items, this.values, id, this.options)
    if (!changed) return
    if (!this.options.values) this.current.set(id, checked)
    return { id, checked, values: next }
  }

  reset(): void {
    for (const [id, checked] of this.defaults) this.current.set(id, checked)
  }

  isLocked(id: string): boolean {
    return !!(this.options.readOnly || this.items.find(item => item.id === id)?.readOnly)
  }

  get view(): SettingsListView {
    const { options, id, values } = this
    const title = options.title?.trim() ? options.title : undefined
    const description = options.description?.trim() ? options.description : undefined
    const titleId = `${id}-title`
    const descriptionId = `${id}-description`
    return {
      title,
      titleId,
      headingLevel: options.headingLevel ?? 3,
      description,
      descriptionId,
      ariaLabel: options.ariaLabel,
      labelledBy: title && !options.ariaLabel ? titleId : undefined,
      describedBy: description ? descriptionId : undefined,
      variant: options.variant === 'plain' ? 'plain' : 'card',
      size: options.size ?? 'md',
      divided: options.divided !== false,
      rows: this.items.map((item): SettingsListRow => {
        const base = `${id}-${encodeURIComponent(item.id)}`
        const isSwitch = item.kind !== 'value'
        const checked = isSwitch && !!values[item.id]
        const value = resolveSettingsDisplayValue(item, checked)
        return {
          id: item.id,
          isSwitch,
          label: item.label,
          description: item.description || undefined,
          value,
          checked,
          disabled: !!(options.disabled || item.disabled),
          readOnly: !!(options.readOnly || item.readOnly),
          name: item.name || undefined,
          formValue: item.formValue ?? 'on',
          inputId: `${base}-input`,
          descriptionId: `${base}-description`,
          valueId: `${base}-value`,
          describedBy: mergeAriaIds(item.description ? `${base}-description` : undefined, value ? `${base}-value` : undefined),
        }
      }),
    }
  }
}

export interface SettingsListBinding {
  handlers(): Pick<SettingsListOptions, 'onItemChange' | 'onValuesChange'>
  /** Renders the current `state.view`, then calls `update()`. */
  render(): void
}

/** Connects the native switches of a rendered SettingsList to its state. Call `dispose` on unmount. */
export class SettingsListController {
  private readonly events = new AbortController()

  constructor(
    private readonly root: HTMLElement,
    private readonly state: SettingsListState,
    binding: SettingsListBinding,
  ) {
    const { signal } = this.events
    root.addEventListener('click', event => {
      // A native checkbox has no read-only state. Cancelling the click also cancels Space and a press on the label.
      const id = this.itemId(event.target)
      if (id !== undefined && state.isLocked(id)) event.preventDefault()
    }, { signal })
    root.addEventListener('change', event => {
      const id = this.itemId(event.target)
      if (id === undefined) return
      const change = state.toggle(id)
      this.update()
      if (change) {
        const { onItemChange, onValuesChange } = binding.handlers()
        onItemChange?.(change.id, change.checked, change.values)
        onValuesChange?.(change.values)
      }
      binding.render()
    }, { signal })
    connectFieldLifecycle(root, signal, {
      leave() {},
      invalid() {},
      noValidateChange() {},
      reset: () => {
        state.reset()
        this.update()
        binding.render()
      },
    })
    this.update()
  }

  /** Call after every render. The browser changes a pressed switch by itself, so the state is written back here. */
  update(): void {
    const { values } = this.state
    for (const input of this.root.querySelectorAll<HTMLInputElement>('.settings-list-switch-input')) {
      const id = this.itemId(input)
      if (id !== undefined) input.checked = !!values[id]
    }
  }

  dispose(): void {
    this.events.abort()
  }

  private itemId(target: EventTarget | null): string | undefined {
    if (!(target instanceof Element) || !target.matches('.settings-list-switch-input')) return
    return target.closest<HTMLElement>('.settings-list-row')?.dataset.itemId
  }
}
