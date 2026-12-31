import { mergeAriaIds } from './a11y.js'
import type { AccessibilityProps } from './a11y.js'
import { filterCatalogItems, syncPopover } from './catalog-picker.js'
import { ContentController } from './content-controller.js'
import { connectFieldLifecycle, redirectProxyFocus } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { observeInteractOutside } from './interact-outside.js'
import { foldSearchText } from './search-text.js'
import type { InputVariant, Radius, Size, ValidationBehavior } from './types.js'
import { h } from './view.js'
import type { ViewContent } from './view.js'

export interface RichSelectOption {
  value: string
  label: string
  /** Second line under the label. */
  description?: string
  /** Address of a small picture. It is decoration: the label has to say the same. */
  image?: string
  /** Emoji, symbol, or initials in the place of a picture. */
  badge?: string
  /** Short text at the end, such as a price or a code. */
  trailing?: string
  /** Options with the same group stand together under its name. */
  group?: string
  /** Other words that search finds. */
  keywords?: readonly string[]
  disabled?: boolean
}

export interface RichSelectLabels {
  /** Accessible name when there is no `label` or `aria-label`. */
  field: string
  placeholder: string
  search: string
  clear: string
  empty: string
  loading: string
  required: string
  /** Spoken after a search. */
  results: (count: number) => string
  /** Spoken after a change when several options can be chosen. */
  selected: (count: number) => string
}

export interface RichSelectOptions extends AccessibilityProps {
  options: readonly RichSelectOption[]
  selectionMode?: 'single' | 'multiple'
  selectedKeys?: Iterable<string>
  defaultSelectedKeys?: Iterable<string>
  /** Adds a search field to the list. */
  searchable?: boolean
  clearable?: boolean
  /** With several choices, how many names the closed field shows before "+2". Defaults to 3. */
  maxShown?: number
  /** The options are still on their way. */
  loading?: boolean
  name?: string
  label?: string
  placeholder?: string
  description?: string
  errorMessage?: string
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
  validationBehavior?: ValidationBehavior
  variant?: InputVariant
  size?: Size
  radius?: Radius
  /** Defaults to true. */
  fullWidth?: boolean
  /** Language of search. Defaults to the language of the localization provider. */
  locale?: string
  labels?: Partial<RichSelectLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
  onSelectionChange?: (keys: string[]) => void
  onOpenChange?: (open: boolean) => void
}

const richSelectLabels = /* @__PURE__ */ labelTable<RichSelectLabels>(({ t }) => ({
  field: t('richSelect.field', 'Choice'),
  placeholder: t('richSelect.placeholder', 'Choose an option'),
  search: t('richSelect.search', 'Search options'),
  clear: t('richSelect.clear', 'Clear selection'),
  empty: t('richSelect.empty', 'No options found.'),
  loading: t('richSelect.loading', 'Loading options…'),
  required: t('richSelect.required', 'Choose an option.'),
  results: count => t('richSelect.results', { one: '{count} option available.', other: '{count} options available.' }, { count }),
  selected: count => t('richSelect.selected', { one: '{count} option chosen.', other: '{count} options chosen.' }, { count }),
}))

/** Groups in the order of their first option. Options without a group come first. */
export function groupRichOptions(options: readonly RichSelectOption[]): { name: string | undefined; options: RichSelectOption[] }[] {
  const groups = new Map<string | undefined, RichSelectOption[]>([[undefined, []]])
  for (const option of options) {
    const name = option.group || undefined
    const group = groups.get(name)
    if (group) group.push(option)
    else groups.set(name, [option])
  }
  return [...groups].filter(([, list]) => list.length).map(([name, list]) => ({ name, options: list }))
}

const steps: Readonly<Record<string, number>> = {
  ArrowDown: 1, ArrowUp: -1, PageDown: 10, PageUp: -10, Home: Number.NEGATIVE_INFINITY, End: Number.POSITIVE_INFINITY,
}
const TYPE_AHEAD_MS = 700

/** A button that opens a list of options with pictures, second lines, and groups, for one choice or several. */
export class RichSelectController extends ContentController<RichSelectOptions> {
  private own: readonly string[] | undefined
  private open = false
  private query = ''
  private active: string | undefined
  private touched = false
  private error = ''
  private noValidate = false
  private revealActive = false
  private typed = { text: '', time: 0 }

  private get labels() { return richSelectLabels(this.options.labels, this.options.i18n) }
  private get locale(): string { return this.options.locale ?? this.options.i18n?.locale ?? 'en' }
  private get isMultiple(): boolean { return this.options.selectionMode === 'multiple' }
  private get isLocked(): boolean { return Boolean(this.options.disabled || this.options.readOnly) }
  /** Chosen values. A value that the list does not offer stays: its option may still be on its way. */
  private get selected(): readonly string[] {
    const { selectedKeys } = this.options
    const keys = selectedKeys === undefined ? this.own ?? [] : [...new Set(selectedKeys)]
    return this.isMultiple ? keys : keys.slice(0, 1)
  }
  /** Options in the order of the list, so that the arrow keys follow what a person sees. */
  private get matches(): readonly RichSelectOption[] {
    if (!this.open) return []
    const { options: { options = [] }, query } = this
    // The best match comes first only while nothing divides the list.
    const found = query.trim()
      ? filterCatalogItems(options.map(option => ({ ...option, secondary: option.description })), query, this.locale)
      : options
    return groupRichOptions(found as readonly RichSelectOption[]).flatMap(group => group.options)
  }

  private get trigger() { return this.find<HTMLButtonElement>('catalog-picker-trigger') }
  private get popup() { return this.find<HTMLElement>('catalog-picker-popup') }
  private get search() { return this.find<HTMLInputElement>('catalog-picker-search') }
  private get list() { return this.find<HTMLElement>('catalog-picker-list') }

  /** Chosen values now. */
  get selectedKeys(): string[] {
    this.prepare()
    return [...this.selected]
  }

  /** Replaces the choice from code. Has no effect while the owner sets `selectedKeys`. */
  setSelectedKeys(keys: Iterable<string>): void {
    this.own = [...new Set(keys)]
    this.render()
  }

  protected override prepare() {
    this.own ??= [...new Set(this.options.defaultSelectedKeys)]
    if (this.isLocked) this.open = false
  }

  protected listen(root: HTMLElement, signal: AbortSignal) {
    root.addEventListener('click', event => this.click(event), { signal })
    root.addEventListener('mousedown', event => {
      // Focus stays in the search field or on the list.
      if (event.target instanceof Element && event.target.closest('.catalog-picker-list, .catalog-picker-empty')) event.preventDefault()
    }, { signal })
    root.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || !(event.target instanceof Element)) return
      const value = event.target.closest<HTMLElement>('.catalog-picker-option')?.dataset.value
      if (value === undefined || value === this.active || this.optionOf(value)?.disabled) return
      this.active = value
      this.render()
    }, { signal })
    root.addEventListener('keydown', event => this.keydown(event), { signal })
    // The search field is not part of the form value, so its edits stay inside.
    root.addEventListener('change', event => { if (event.target === this.search) event.stopPropagation() }, { signal })
    root.addEventListener('input', event => {
      if (event.target !== this.search) return
      event.stopPropagation()
      this.query = (event.target as HTMLInputElement).value
      const { matches, labels } = this
      this.active = this.query.trim() ? matches.find(option => !option.disabled)?.value : this.selected[0]
      this.revealActive = true
      this.announce(matches.length ? labels.results(matches.length) : labels.empty)
      this.render()
    }, { signal })
    // The browser focuses the form input when it rejects it. The trigger is the part to use.
    redirectProxyFocus(root, '.catalog-picker-value', signal, () => this.trigger)

    const validate = () => {
      this.touched = true
      this.render()
    }
    root.closest('form')?.addEventListener('submit', validate, { signal })
    connectFieldLifecycle(root, signal, {
      leave: () => {
        this.close()
        validate()
      },
      invalid: validate,
      reset: () => {
        this.own = undefined
        this.touched = false
        this.announce('')
        this.close()
        this.render()
      },
      noValidateChange: noValidate => {
        if (this.noValidate === noValidate) return
        this.noValidate = noValidate
        this.render()
      },
    })
    signal.addEventListener('abort', observeInteractOutside(() => [this.popup, this.trigger], () => this.close()), { once: true })
    signal.addEventListener('abort', () => { this.open = false }, { once: true })
  }

  protected override updated() {
    const { popup, open } = this
    const control = this.find<HTMLElement>('catalog-picker-control')
    if (open && control && popup) {
      const anchor = `--${this.idPrefix}`
      control.style.setProperty('anchor-name', anchor)
      popup.style.setProperty('position-anchor', anchor)
    }
    syncPopover(popup, open)
    // The browser needs a real field to stop the form. Its message goes away with the error.
    this.find<HTMLInputElement>('catalog-picker-value')?.setCustomValidity(this.behavior === 'native' ? this.options.errorMessage ?? '' : '')
    if (!open || !this.revealActive) return
    this.revealActive = false
    this.find<HTMLElement>('catalog-picker-list')?.querySelector('[data-active="true"]')?.scrollIntoView?.({ block: 'nearest' })
  }

  private get behavior(): ValidationBehavior { return this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native') }

  private optionOf(value: string): RichSelectOption | undefined { return this.options.options?.find(option => option.value === value) }

  private show() {
    if (this.open || this.isLocked) return
    this.open = true
    this.query = ''
    const { matches, selected } = this
    this.active = (matches.find(option => option.value === selected[0] && !option.disabled) ?? matches.find(option => !option.disabled))?.value
    this.revealActive = true
    this.render()
    const target = this.search ?? this.list
    target?.focus({ preventScroll: true })
    this.options.onOpenChange?.(true)
  }

  private close(restoreFocus = false) {
    if (!this.open) return
    // First, because focus would be lost together with the popup.
    if (restoreFocus) this.trigger?.focus()
    this.open = false
    this.query = ''
    this.render()
    this.options.onOpenChange?.(false)
  }

  private request(next: readonly string[]) {
    if (this.options.selectedKeys === undefined) this.own = next
    this.touched = true
    if (this.isMultiple) this.announceOnce(() => this.selected.length === next.length, this.labels.selected(next.length))
    // Drawn first: the callback may send the form.
    this.render()
    this.options.onSelectionChange?.([...next])
  }

  private choose(value: string | undefined) {
    const option = value === undefined ? undefined : this.optionOf(value)
    if (!option || option.disabled || this.isLocked) return
    const { selected } = this
    this.active = option.value
    if (this.isMultiple) {
      this.request(selected.includes(option.value) ? selected.filter(key => key !== option.value) : [...selected, option.value])
      return
    }
    this.close(true)
    if (selected[0] !== option.value) this.request([option.value])
  }

  private click(event: MouseEvent) {
    if (!(event.target instanceof Element)) return
    if (event.target.closest('.catalog-picker-clear')) {
      // The button disappears with the last choice.
      this.trigger?.focus()
      this.request([])
    } else if (event.target.closest('.catalog-picker-label')) {
      // Like a native select, the label moves focus and does not open the list.
      this.trigger?.focus()
    } else if (this.trigger?.contains(event.target)) {
      if (this.open) this.close(true)
      else this.show()
    } else this.choose(event.target.closest<HTMLElement>('.catalog-picker-option')?.dataset.value)
  }

  private move(step: number) {
    const enabled = this.matches.filter(option => !option.disabled)
    if (!enabled.length) return
    const index = enabled.findIndex(option => option.value === this.active)
    const next = index < 0 ? (step > 0 ? 0 : enabled.length - 1) : Math.max(0, Math.min(enabled.length - 1, index + step))
    this.active = enabled[next]!.value
    this.revealActive = true
    this.render()
  }

  /** Goes to the next option that starts with the typed letters, like a native select. */
  private typeAhead(letter: string, time: number) {
    const { locale } = this
    this.typed = { text: time - this.typed.time < TYPE_AHEAD_MS ? this.typed.text + letter : letter, time }
    const text = foldSearchText(this.typed.text, locale)
    // The same letter again means the next option with it.
    const isRepeated = [...text].every(character => character === text[0])
    const wanted = isRepeated ? text[0]! : text
    const enabled = this.matches.filter(option => !option.disabled)
    const start = enabled.findIndex(option => option.value === this.active) + (isRepeated ? 1 : 0)
    const found = [...enabled.slice(start), ...enabled.slice(0, start)].find(option => foldSearchText(option.label, locale).startsWith(wanted))
    if (!found) return
    this.active = found.value
    this.revealActive = true
    this.render()
  }

  private keydown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return
    const { trigger, open, search, list } = this
    if (!open) {
      if (event.target === trigger && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
        event.preventDefault()
        this.show()
      }
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      // A dialog around the field must stay open.
      event.stopPropagation()
      this.close(true)
      return
    }
    if (event.key === 'Tab') {
      // The browser then moves on from the field itself.
      this.close(true)
      return
    }
    if (event.target !== search && event.target !== list || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key === 'Enter' || event.key === ' ' && event.target === list) {
      event.preventDefault()
      if (!event.repeat) this.choose(this.active)
      return
    }
    // In the search field Home and End belong to the text.
    const step = event.shiftKey || event.target === search && (event.key === 'Home' || event.key === 'End') ? undefined : steps[event.key]
    if (step !== undefined) {
      event.preventDefault()
      this.move(step)
    } else if (event.target === list && event.key.length === 1) {
      event.preventDefault()
      this.typeAhead(event.key, event.timeStamp)
    }
  }

  protected override rootAttributes() {
    const { variant = 'flat', size = 'md', radius, fullWidth = true, disabled, required } = this.options
    const flag = (isOn: boolean | undefined) => isOn ? 'true' : undefined
    return {
      'data-variant': variant, 'data-size': size, 'data-radius': radius, 'data-full-width': flag(fullWidth),
      'data-disabled': flag(disabled), 'data-required': flag(required), 'data-invalid': flag(Boolean(this.error)),
    }
  }

  protected content(): ViewContent {
    const { options, labels, selected, isMultiple, isLocked, open, behavior, idPrefix } = this
    const { label, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, description, errorMessage, disabled, readOnly, maxShown = 3, loading, name } = options
    const id = (part: string) => idPrefix && `${idPrefix}-${part}`
    const isEmpty = selected.length === 0
    const isRequired = Boolean(options.required) && !isLocked
    const error = this.error = errorMessage || (isRequired && isEmpty && (this.touched || behavior === 'aria') ? labels.required : '')
    const chosen = selected.map(value => this.optionOf(value) ?? { value, label: value } as RichSelectOption)
    const visible = chosen.slice(0, isMultiple ? Math.max(1, maxShown) : 1)
    const single = isMultiple ? undefined : chosen[0]
    // Not by the id of the label, which does not exist on a server.
    const fieldName = ariaLabelledby && !ariaLabel ? { 'aria-labelledby': ariaLabelledby } : { 'aria-label': ariaLabel ?? label ?? labels.field }

    const { matches } = this
    const active = matches.find(option => option.value === this.active && !option.disabled) ?? matches.find(option => !option.disabled)
    this.active = active?.value
    const position = new Map(matches.map((option, index) => [option.value, index]))
    const optionId = (option: RichSelectOption | undefined) => option && id(`option-${option.value.replace(/[^\w-]/g, '_')}-${position.get(option.value)}`)

    const picture = ({ image, badge }: RichSelectOption) => image
      ? h('img', { class: 'rich-select-image', src: image, alt: '', loading: 'lazy' })
      : badge && h('span', { class: 'catalog-picker-badge', 'aria-hidden': 'true' }, badge)
    const row = (option: RichSelectOption) => h('div', {
      key: `option-${option.value}`,
      id: optionId(option),
      class: 'catalog-picker-option',
      role: 'option',
      'aria-selected': selected.includes(option.value),
      'aria-disabled': option.disabled || undefined,
      'data-value': option.value,
      'data-active': option === active,
    },
    picture(option),
    h('span', { class: 'catalog-picker-option-text' },
      h('span', { class: 'catalog-picker-option-label' }, option.label),
      option.description && h('span', { class: 'catalog-picker-secondary' }, option.description)),
    option.trailing && h('span', { class: 'catalog-picker-code' }, option.trailing))

    const groups = groupRichOptions(matches)
    return [
      label && h('span', { class: 'catalog-picker-label' }, label),
      h('div', { class: 'catalog-picker-control' },
        h('button', {
          type: 'button',
          class: 'catalog-picker-trigger',
          role: 'combobox',
          disabled: Boolean(disabled),
          'aria-required': options.required ? true : undefined,
          'aria-readonly': readOnly ? true : undefined,
          'aria-invalid': error ? true : undefined,
          'aria-haspopup': options.searchable ? 'dialog' : 'listbox',
          'aria-expanded': open,
          'aria-controls': id(options.searchable ? 'popup' : 'list'),
          ...fieldName,
          'aria-describedby': mergeAriaIds(options['aria-describedby'], description ? id('description') : undefined, error ? id('error') : undefined),
          'data-empty': isEmpty,
        },
        h('span', { class: 'catalog-picker-trigger-main' },
          single && picture(single),
          h('span', {}, visible.map(option => option.label).join(', ') || options.placeholder || labels.placeholder)),
        chosen.length > visible.length && h('span', { class: 'rich-select-more' }, `+${chosen.length - visible.length}`),
        single?.trailing && h('span', { class: 'catalog-picker-code' }, single.trailing),
        h('svg', {
          class: 'catalog-picker-chevron', 'aria-hidden': 'true', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
          'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
        }, h('path', { d: 'm6 9 6 6 6-6' }))),
        options.clearable && !isEmpty && !isLocked && h('button', { type: 'button', class: 'catalog-picker-clear', 'aria-label': labels.clear }, '×'),
        // Carries the value of one choice, and stops an empty required form.
        h('input', {
          type: 'text',
          class: 'catalog-picker-value',
          name: isMultiple ? undefined : name,
          value: selected.join(','),
          disabled: Boolean(disabled),
          required: isRequired && behavior === 'native',
          tabindex: -1,
          'aria-hidden': 'true',
          autocomplete: 'off',
        }),
        isMultiple && name && selected.map(value => h('input', { key: `value-${value}`, type: 'hidden', name, value, disabled: Boolean(disabled) }))),
      h('div', {
        id: id('popup'),
        class: 'catalog-picker-popup',
        popover: 'manual',
        role: options.searchable ? 'dialog' : undefined,
        ...(options.searchable && fieldName),
        hidden: !open,
      },
      options.searchable && h('input', {
        type: 'text',
        class: 'catalog-picker-search',
        role: 'combobox',
        value: this.query,
        autocomplete: 'off',
        'aria-autocomplete': 'list',
        'aria-haspopup': 'listbox',
        'aria-expanded': matches.length > 0,
        'aria-controls': id('list'),
        'aria-activedescendant': optionId(active),
        'aria-label': labels.search,
        placeholder: labels.search,
      }),
      h('div', {
        id: id('list'),
        class: 'catalog-picker-list',
        role: 'listbox',
        tabindex: options.searchable ? undefined : 0,
        'aria-multiselectable': isMultiple ? true : undefined,
        'aria-activedescendant': options.searchable ? undefined : optionId(active),
        'aria-busy': loading ? true : undefined,
        ...fieldName,
        hidden: options.searchable && matches.length === 0,
      }, groups.map((group, index) => group.name === undefined
        ? group.options.map(row)
        : h('div', { key: `group-${group.name}`, class: 'rich-select-group', role: 'group', 'aria-labelledby': id(`group-${index}`) },
          h('div', { id: id(`group-${index}`), class: 'rich-select-group-label', role: 'presentation' }, group.name),
          group.options.map(row)))),
      h('p', { class: 'catalog-picker-empty', 'aria-hidden': 'true', hidden: matches.length > 0 }, loading ? labels.loading : labels.empty)),
      description && h('p', { id: id('description'), class: 'catalog-picker-description' }, description),
      h('p', { id: id('error'), class: 'catalog-picker-error', 'aria-live': 'polite', hidden: !error }, error),
      this.statusView('catalog-picker-status'),
    ]
  }
}
