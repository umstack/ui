import '@umstack/core/css/settings-list'
import {
  SettingsListController,
  SettingsListState,
  type SettingsListItem,
  type SettingsListOptions,
  type SettingsListRow,
  type Size,
} from '@umstack/core'
import { arrange, element, setAttr, setData, setText } from './dom.js'

let settingsListId = 0

class SettingsRow {
  readonly root = element('li', 'settings-list-row')
  readonly isSwitch: boolean
  private readonly info = element('div', 'settings-list-info')
  private readonly trailing = element('div', 'settings-list-trailing')
  private readonly label: HTMLElement
  private readonly help = element('span', 'settings-list-item-description')
  private readonly value = element('span', 'settings-list-value')
  private readonly control = element('span', 'settings-list-switch')
  private readonly input = element('input', 'settings-list-switch-input')

  constructor({ id, isSwitch, inputId, descriptionId, valueId }: SettingsListRow) {
    this.isSwitch = isSwitch
    this.root.dataset.itemId = id
    this.label = element(isSwitch ? 'label' : 'span', 'settings-list-label')
    if (isSwitch) this.label.setAttribute('for', inputId)
    this.help.id = descriptionId
    this.value.id = valueId
    this.input.id = inputId
    this.input.type = 'checkbox'
    this.input.setAttribute('role', 'switch')
    const track = element('span', 'settings-list-switch-track')
    track.setAttribute('aria-hidden', 'true')
    track.append(element('span', 'settings-list-switch-thumb'))
    this.control.append(this.input, track)
    this.root.append(this.info, this.trailing)
  }

  render(row: SettingsListRow) {
    const { input } = this
    setData(this.root, 'disabled', row.disabled ? '' : null)
    setData(this.root, 'readonly', row.readOnly ? '' : null)
    setText(this.label, row.label)
    setText(this.help, row.description ?? '')
    arrange(this.info, row.description ? [this.label, this.help] : [this.label])
    setText(this.value, row.value)
    arrange(this.trailing, [...(row.value ? [this.value] : []), ...(row.isSwitch ? [this.control] : [])])
    setAttr(input, 'name', row.name ?? null)
    setAttr(input, 'value', row.formValue)
    input.defaultChecked = row.checked
    input.checked = row.checked
    input.disabled = row.disabled
    setAttr(input, 'aria-readonly', row.readOnly ? 'true' : null)
    setAttr(input, 'aria-describedby', row.describedBy ?? null)
  }
}

export class UmSettingsList extends HTMLElement {
  static observedAttributes = [
    'items', 'values', 'default-values', 'title', 'heading-level', 'description', 'aria-label',
    'divided', 'variant', 'size', 'disabled', 'read-only', 'disable-animation',
  ]

  private _items: readonly SettingsListItem[] | undefined
  private _values: Readonly<Record<string, boolean>> | undefined
  private _defaultValues: Readonly<Record<string, boolean>> | undefined
  private _onItemChange: SettingsListOptions['onItemChange']
  private _onValuesChange: SettingsListOptions['onValuesChange']
  private readonly root = element('section', 'settings-list')
  private readonly header = element('div', 'settings-list-header')
  private heading: HTMLElement = element('h3', 'settings-list-title')
  private readonly help = element('p', 'settings-list-description')
  private readonly list = element('ul', 'settings-list-items')
  private readonly rows = new Map<string, SettingsRow>()
  private state: SettingsListState | undefined
  private controller: SettingsListController | undefined

  get items(): readonly SettingsListItem[] { return this._items ?? this.parseJsonAttr<SettingsListItem[]>('items') ?? [] }
  set items(next: readonly SettingsListItem[]) { this._items = next; this.render() }

  get values(): Readonly<Record<string, boolean>> | undefined { return this._values }
  set values(next: Readonly<Record<string, boolean>> | undefined) { this._values = next; this.render() }

  get defaultValues(): Readonly<Record<string, boolean>> | undefined { return this._defaultValues }
  set defaultValues(next: Readonly<Record<string, boolean>> | undefined) { this._defaultValues = next; this.render() }

  get onItemChange(): SettingsListOptions['onItemChange'] { return this._onItemChange }
  set onItemChange(fn: SettingsListOptions['onItemChange']) { this._onItemChange = fn }

  get onValuesChange(): SettingsListOptions['onValuesChange'] { return this._onValuesChange }
  set onValuesChange(fn: SettingsListOptions['onValuesChange']) { this._onValuesChange = fn }

  connectedCallback() {
    if (!this.state) {
      this.state = new SettingsListState(`um-settings-list-${++settingsListId}`, this.readOptions())
      this.list.setAttribute('role', 'list')
      this.append(this.root)
    }
    this.render()
    this.controller?.dispose()
    this.controller = new SettingsListController(this.root, this.state, {
      handlers: () => this.readOptions(),
      render: () => this.render(),
    })
  }

  disconnectedCallback() {
    this.controller?.dispose()
    this.controller = undefined
  }

  attributeChangedCallback() {
    this.render()
  }

  private render() {
    if (!this.state) return
    const options = this.readOptions()
    this.state.sync(options)
    const { view } = this.state
    const { root } = this
    setAttr(root, 'aria-label', view.ariaLabel ?? null)
    setAttr(root, 'aria-labelledby', view.labelledBy ?? null)
    setAttr(root, 'aria-describedby', view.describedBy ?? null)
    setData(root, 'variant', view.variant)
    setData(root, 'size', view.size)
    setData(root, 'divided', view.divided ? '' : null)
    setData(root, 'disabled', options.disabled ? '' : null)
    setData(root, 'disableAnimation', options.disableAnimation ? '' : null)

    if (this.heading.localName !== `h${view.headingLevel}`) {
      this.heading = element(`h${view.headingLevel}`, 'settings-list-title')
    }
    this.heading.id = view.titleId
    setText(this.heading, view.title ?? '')
    this.help.id = view.descriptionId
    setText(this.help, view.description ?? '')
    const header = [...(view.title ? [this.heading] : []), ...(view.description ? [this.help] : [])]
    arrange(this.header, header)

    arrange(this.list, view.rows.map(row => {
      let node = this.rows.get(row.id)
      if (node?.isSwitch !== row.isSwitch) {
        node = new SettingsRow(row)
        this.rows.set(row.id, node)
      }
      node.render(row)
      return node.root
    }))
    for (const [id, row] of this.rows) if (row.root.parentNode !== this.list) this.rows.delete(id)
    arrange(root, header.length ? [this.header, this.list] : [this.list])
    this.controller?.update()
  }

  private parseJsonAttr<T>(name: string): T | undefined {
    const raw = this.getAttribute(name)
    if (!raw) return undefined
    try { return JSON.parse(raw) as T } catch { return undefined }
  }

  private readOptions(): SettingsListOptions {
    const headingLevel = Number(this.getAttribute('heading-level'))
    return {
      items: this.items,
      values: this._values ?? this.parseJsonAttr<Record<string, boolean>>('values'),
      defaultValues: this._defaultValues ?? this.parseJsonAttr<Record<string, boolean>>('default-values'),
      title: this.getAttribute('title') ?? undefined,
      headingLevel: headingLevel >= 2 && headingLevel <= 6 ? headingLevel as SettingsListOptions['headingLevel'] : undefined,
      description: this.getAttribute('description') ?? undefined,
      ariaLabel: this.getAttribute('aria-label') ?? undefined,
      divided: this.getAttribute('divided') !== 'false',
      variant: this.getAttribute('variant') === 'plain' ? 'plain' : 'card',
      size: (this.getAttribute('size') as Size | null) ?? undefined,
      disabled: this.hasAttribute('disabled') && this.getAttribute('disabled') !== 'false',
      readOnly: this.hasAttribute('read-only') && this.getAttribute('read-only') !== 'false',
      disableAnimation: this.hasAttribute('disable-animation') && this.getAttribute('disable-animation') !== 'false',
      onItemChange: (id, checked, values) => {
        this._onItemChange?.(id, checked, values)
        this.dispatchEvent(new CustomEvent('um-item-change', { detail: { id, checked, values }, bubbles: true, composed: true }))
      },
      onValuesChange: values => {
        this._onValuesChange?.(values)
        this.dispatchEvent(new CustomEvent('um-values-change', { detail: { values }, bubbles: true, composed: true }))
      },
    }
  }
}
