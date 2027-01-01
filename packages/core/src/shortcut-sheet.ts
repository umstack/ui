import { DialogController } from './dialog.js'
import { bindHotkey, describeHotkey } from './hotkey.js'
import type { I18nContextValue } from './i18n/context.js'
import { englishI18n, pageLocale } from './i18n/labels.js'
import { xIcon } from './icons.js'
import { createButton, createStrokeIcon, KeyedContent, setText } from './overlay-parts.js'
import type { OverlayQueue } from './overlay-queue.js'
import { foldSearchText } from './search-text.js'

export interface ShortcutItem {
  /** Hotkey syntax understood by `describeHotkey`, e.g. `mod+k`, `shift+?`, `g`. */
  keys: string
  label: string
  description?: string
}

export interface ShortcutGroup {
  title: string
  items: readonly ShortcutItem[]
}

export interface ShortcutSheetOptions {
  groups: readonly ShortcutGroup[]
  open?: boolean
  defaultOpen?: boolean
  /** Shortcut that opens and closes the sheet. Defaults to `'?'`. It does nothing while someone types. `false` turns it off. */
  hotkey?: string | false
  searchable?: boolean
  label?: string
  searchPlaceholder?: string
  emptyContent?: string
  closeLabel?: string
  /** Spoken after each search. */
  formatResults?: (count: number) => string
  locale?: string
  queue?: boolean | OverlayQueue
  disableAnimation?: boolean
  onOpenChange?: (open: boolean) => void
  /** Texts of the page's locale provider. The text options win over it. */
  i18n?: I18nContextValue
}

let nextShortcutSheetId = 0

/** The sheet with all keyboard shortcuts. */
export class ShortcutSheetController {
  private readonly id = `um-shortcut-sheet-${++nextShortcutSheetId}`
  private internalOpen = false
  private initialized = false
  private query = ''
  private boundHotkey: string | false | undefined
  private releaseHotkey: (() => void) | undefined
  private events: AbortController | undefined
  private dialogController: DialogController | undefined

  private dialog!: HTMLDialogElement
  private headingEl!: HTMLHeadingElement
  private closeBtn!: HTMLButtonElement
  private searchWrap!: HTMLDivElement
  private searchInput!: HTMLInputElement
  private groupList!: KeyedContent
  private statusEl!: HTMLSpanElement

  constructor(
    readonly root: HTMLElement,
    private readOptions: () => ShortcutSheetOptions,
  ) {}

  connect() {
    this.disconnect()
    this.events = new AbortController()
    const { signal } = this.events
    this.build()
    this.dialogController = new DialogController(this.dialog, this.id)
    this.dialogController.connect(signal)
    this.searchInput.addEventListener('input', () => {
      this.query = this.searchInput.value
      this.renderGroups()
    }, { signal })
    this.sync()
  }

  disconnect() {
    this.events?.abort()
    this.events = undefined
    this.dialogController = undefined
    this.releaseHotkey?.()
    this.releaseHotkey = undefined
    this.boundHotkey = undefined
    this.query = ''
  }

  sync() {
    if (!this.events) return
    const options = this.readOptions()
    const { t } = options.i18n ?? englishI18n
    if (!this.initialized) {
      this.internalOpen = Boolean(options.defaultOpen)
      this.initialized = true
    }
    const hotkey = options.hotkey ?? '?'
    if (hotkey !== this.boundHotkey) {
      this.releaseHotkey?.()
      this.boundHotkey = hotkey
      this.releaseHotkey = hotkey
        ? bindHotkey(hotkey, () => this.requestOpen(!this.open), { disabled: () => this.blocked })
        : undefined
    }

    const { open } = this
    const searchable = options.searchable !== false
    const searchLabel = options.searchPlaceholder || t('shortcutSheet.search', 'Filter shortcuts…')
    setText(this.headingEl, options.label || t('shortcutSheet.label', 'Keyboard shortcuts'))
    this.closeBtn.setAttribute('aria-label', options.closeLabel || t('shortcutSheet.close', 'Close'))
    this.searchWrap.hidden = !searchable
    this.searchInput.placeholder = searchLabel
    this.searchInput.setAttribute('aria-label', searchLabel)
    this.dialog.toggleAttribute('data-disable-animation', Boolean(options.disableAnimation))
    // Cleared while closed, because a queue decides when the sheet opens again.
    if (!open) this.query = this.searchInput.value = ''
    this.renderGroups()

    this.dialogController?.update({
      open,
      dismissable: true,
      queue: options.queue,
      headingSelector: '.modal-header',
      initialFocus: () => (searchable ? this.searchInput : this.closeBtn),
      onRequestClose: () => this.requestOpen(false),
    })
  }

  private get open() { return this.readOptions().open ?? this.internalOpen }

  /** Another dialog waits for an answer, and the page behind it is not available. */
  private get blocked() {
    return !this.open && this.root.ownerDocument.querySelector('dialog[open][aria-modal="true"]') !== null
  }

  private requestOpen(open: boolean) {
    const options = this.readOptions()
    if (options.open === undefined) this.internalOpen = open
    options.onOpenChange?.(open)
    this.sync()
  }

  private renderGroups() {
    const options = this.readOptions()
    const { t } = options.i18n ?? englishI18n
    const locale = pageLocale(options.locale, options.i18n)
    const doc = this.root.ownerDocument
    const words = foldSearchText(this.query, locale).split(/\s+/).filter(Boolean)
    const groups = (options.groups ?? []).map(({ title, items }) => ({
      title,
      items: items.filter(({ keys, label, description = '' }) => {
        const text = foldSearchText(`${title} ${label} ${description} ${keys}`, locale)
        return words.every(word => text.includes(word))
      }),
    })).filter(({ items }) => items.length > 0)
    const count = groups.reduce((sum, { items }) => sum + items.length, 0)
    const empty = options.emptyContent || t('shortcutSheet.empty', 'No matching shortcuts')

    this.groupList.render([groups, empty], () => {
      if (count > 0) return groups.map(group => this.createGroup(doc, group))
      const message = doc.createElement('p')
      message.className = 'shortcut-sheet-empty'
      message.textContent = empty
      return [message]
    })
    setText(this.statusEl, words.length === 0 ? ''
      : count === 0 ? empty
      : options.formatResults?.(count) ?? t('shortcutSheet.results', { one: '{count} shortcut found', other: '{count} shortcuts found' }, { count }))
  }

  private createGroup(doc: Document, { title, items }: ShortcutGroup) {
    const section = doc.createElement('section')
    section.className = 'shortcut-sheet-group'
    const heading = doc.createElement('h3')
    heading.className = 'shortcut-sheet-group-title'
    heading.textContent = title
    const list = doc.createElement('dl')
    list.className = 'shortcut-sheet-list'
    list.append(...items.map(item => {
      const row = doc.createElement('div')
      row.className = 'shortcut-sheet-row'
      const label = doc.createElement('dt')
      label.className = 'shortcut-sheet-label'
      const name = doc.createElement('span')
      name.textContent = item.label
      label.append(name)
      if (item.description) {
        const description = doc.createElement('span')
        description.className = 'shortcut-sheet-description'
        description.textContent = item.description
        label.append(description)
      }
      const keys = doc.createElement('dd')
      keys.className = 'shortcut-sheet-keys'
      keys.append(...describeHotkey(item.keys).keys.map(key => {
        const kbd = doc.createElement('kbd')
        kbd.className = 'kbd'
        kbd.dataset.size = 'sm'
        kbd.textContent = key
        return kbd
      }))
      row.append(label, keys)
      return row
    }))
    section.append(heading, list)
    return section
  }

  private build() {
    const doc = this.root.ownerDocument
    const dialog = this.dialog = doc.createElement('dialog')
    dialog.className = 'modal shortcut-sheet'
    Object.assign(dialog.dataset, {
      size: 'lg', radius: 'lg', placement: 'center', shadow: 'lg', backdrop: 'opaque', scrollBehavior: 'inside', hasCloseButton: 'true',
    })
    this.closeBtn = createButton(doc, 'modal-close-btn')
    this.closeBtn.setAttribute('data-dialog-close', '')
    this.closeBtn.append(createStrokeIcon(doc, xIcon))

    const header = doc.createElement('header')
    header.className = 'modal-header'
    this.headingEl = doc.createElement('h2')
    header.append(this.headingEl)

    this.searchInput = doc.createElement('input')
    this.searchInput.type = 'search'
    this.searchInput.className = 'shortcut-sheet-input'
    this.searchInput.autocomplete = 'off'
    this.searchWrap = doc.createElement('div')
    this.searchWrap.className = 'shortcut-sheet-search'
    this.searchWrap.append(this.searchInput)

    const body = doc.createElement('div')
    body.className = 'modal-body shortcut-sheet-body'
    // The list scrolls, and people without a mouse need to reach it.
    body.tabIndex = 0
    this.groupList = new KeyedContent(body)
    this.statusEl = doc.createElement('span')
    this.statusEl.className = 'shortcut-sheet-status'
    this.statusEl.setAttribute('role', 'status')
    dialog.append(this.closeBtn, header, this.searchWrap, body, this.statusEl)
    this.root.replaceChildren(dialog)
  }
}
