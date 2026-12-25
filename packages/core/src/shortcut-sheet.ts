import { DialogController } from './dialog.js'
import { bindHotkey, describeHotkey } from './hotkey.js'
import { xIcon } from './icons.js'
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
  /** Global shortcut that toggles the sheet. Defaults to `'?'`. Pass `false` to disable. */
  hotkey?: string | false
  searchable?: boolean
  label?: string
  searchPlaceholder?: string
  emptyContent?: string
  closeLabel?: string
  locale?: string
  queue?: boolean | OverlayQueue
  disableAnimation?: boolean
  onOpenChange?: (open: boolean) => void
}

let nextShortcutSheetId = 0

/**
 * Framework-free controller for a keyboard shortcut reference sheet opened with `?` (item 601).
 * Builds on DialogController, bindHotkey, describeHotkey, and Ukrainian-aware foldSearchText.
 */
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
  private bodyEl!: HTMLDivElement
  private statusEl!: HTMLSpanElement

  constructor(
    readonly root: HTMLElement,
    private readOptions: () => ShortcutSheetOptions,
  ) {}

  private get doc(): Document { return this.root.ownerDocument }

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

    signal.addEventListener('abort', () => {
      this.releaseHotkey?.()
      this.releaseHotkey = undefined
      this.boundHotkey = undefined
    }, { once: true })

    this.sync()
  }

  disconnect() {
    this.events?.abort()
    this.events = undefined
    this.dialogController = undefined
    this.query = ''
  }

  sync() {
    if (!this.dialog) return
    const opts = this.readOptions()
    if (!this.initialized) {
      this.internalOpen = Boolean(opts.defaultOpen)
      this.initialized = true
    }

    const desiredHotkey = opts.hotkey === undefined ? '?' : opts.hotkey
    if (desiredHotkey !== this.boundHotkey) {
      this.releaseHotkey?.()
      this.boundHotkey = desiredHotkey
      this.releaseHotkey = desiredHotkey
        ? bindHotkey(desiredHotkey, () => this.requestOpen(!this.isOpen(opts)))
        : undefined
    }

    const open = this.isOpen(opts)
    const label = opts.label || 'Keyboard shortcuts'
    const searchable = opts.searchable !== false
    this.headingEl.textContent = label
    this.closeBtn.setAttribute('aria-label', opts.closeLabel || 'Close')
    this.searchWrap.hidden = !searchable
    this.searchInput.placeholder = opts.searchPlaceholder || 'Filter shortcuts…'
    this.searchInput.setAttribute('aria-label', opts.searchPlaceholder || 'Filter shortcuts…')
    if (opts.disableAnimation) this.dialog.setAttribute('data-disable-animation', '')
    else this.dialog.removeAttribute('data-disable-animation')

    const wasOpen = this.dialog.open
    this.dialogController?.update({
      open,
      dismissable: true,
      queue: opts.queue,
      headingSelector: '.modal-header',
      bodySelector: '.modal-body',
      initialFocus: () => (searchable ? this.searchInput : this.closeBtn),
      onRequestClose: () => this.requestOpen(false),
    })

    if (this.dialog.open && !wasOpen) {
      this.query = ''
      this.searchInput.value = ''
    }
    this.renderGroups()
  }

  private isOpen(opts: ShortcutSheetOptions): boolean {
    return opts.open !== undefined ? Boolean(opts.open) : this.internalOpen
  }

  private requestOpen(next: boolean) {
    const opts = this.readOptions()
    if (opts.open === undefined) this.internalOpen = next
    opts.onOpenChange?.(next)
    this.sync()
  }

  private renderGroups() {
    const opts = this.readOptions()
    const doc = this.doc
    const needle = foldSearchText(this.query.trim(), opts.locale)
    const words = needle ? needle.split(/\s+/).filter(Boolean) : []

    let matchCount = 0
    const sections: HTMLElement[] = []

    for (const group of opts.groups ?? []) {
      const matchedItems = group.items.filter(item => {
        if (!words.length) return true
        const haystack = foldSearchText(`${group.title} ${item.label} ${item.description ?? ''} ${item.keys}`, opts.locale)
        return words.every(word => haystack.includes(word))
      })
      if (!matchedItems.length) continue
      matchCount += matchedItems.length

      const section = doc.createElement('section')
      section.className = 'shortcut-sheet-group'
      const title = doc.createElement('h3')
      title.className = 'shortcut-sheet-group-title'
      title.textContent = group.title

      const list = doc.createElement('dl')
      list.className = 'shortcut-sheet-list'

      for (const item of matchedItems) {
        const row = doc.createElement('div')
        row.className = 'shortcut-sheet-row'

        const dt = doc.createElement('dt')
        dt.className = 'shortcut-sheet-label'
        const name = doc.createElement('span')
        name.textContent = item.label
        dt.append(name)
        if (item.description) {
          const desc = doc.createElement('span')
          desc.className = 'shortcut-sheet-description'
          desc.textContent = item.description
          dt.append(desc)
        }

        const dd = doc.createElement('dd')
        dd.className = 'shortcut-sheet-keys'
        const hint = describeHotkey(item.keys)
        dd.setAttribute('aria-keyshortcuts', hint.ariaKeyShortcuts)
        for (const key of hint.keys) {
          const kbd = doc.createElement('kbd')
          kbd.className = 'kbd'
          kbd.dataset.size = 'sm'
          kbd.textContent = key
          dd.append(kbd)
        }

        row.append(dt, dd)
        list.append(row)
      }

      section.append(title, list)
      sections.push(section)
    }

    if (sections.length === 0) {
      const empty = doc.createElement('p')
      empty.className = 'shortcut-sheet-empty'
      empty.textContent = opts.emptyContent || 'No matching shortcuts'
      this.bodyEl.replaceChildren(empty)
    } else {
      this.bodyEl.replaceChildren(...sections)
    }

    if (this.dialog.open && words.length > 0) {
      this.statusEl.textContent = matchCount === 0
        ? (opts.emptyContent || 'No matching shortcuts')
        : `${matchCount} shortcut${matchCount === 1 ? '' : 's'} found`
    } else {
      this.statusEl.textContent = ''
    }
  }

  private build() {
    const doc = this.doc
    this.dialog = doc.createElement('dialog')
    this.dialog.className = 'modal shortcut-sheet'
    Object.assign(this.dialog.dataset, {
      size: 'lg',
      radius: 'lg',
      placement: 'center',
      shadow: 'lg',
      backdrop: 'opaque',
      scrollBehavior: 'inside',
      hasCloseButton: 'true',
    })

    this.closeBtn = doc.createElement('button')
    this.closeBtn.type = 'button'
    this.closeBtn.className = 'modal-close-btn'
    this.closeBtn.setAttribute('data-dialog-close', '')
    const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('aria-hidden', 'true')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('fill', 'none')
    svg.setAttribute('stroke', 'currentColor')
    svg.setAttribute('stroke-width', '2')
    svg.setAttribute('stroke-linecap', 'round')
    const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', xIcon)
    svg.append(path)
    this.closeBtn.append(svg)

    const header = doc.createElement('header')
    header.className = 'modal-header'
    this.headingEl = doc.createElement('h2')
    header.append(this.headingEl)

    this.searchWrap = doc.createElement('div')
    this.searchWrap.className = 'shortcut-sheet-search'
    this.searchInput = doc.createElement('input')
    this.searchInput.type = 'search'
    this.searchInput.className = 'shortcut-sheet-input'
    this.searchInput.autocomplete = 'off'
    this.searchWrap.append(this.searchInput)

    this.bodyEl = doc.createElement('div')
    this.bodyEl.className = 'modal-body shortcut-sheet-body'

    this.statusEl = doc.createElement('span')
    this.statusEl.className = 'shortcut-sheet-status'
    this.statusEl.setAttribute('role', 'status')

    this.dialog.append(this.closeBtn, header, this.searchWrap, this.bodyEl, this.statusEl)
    this.root.replaceChildren(this.dialog)
  }
}
