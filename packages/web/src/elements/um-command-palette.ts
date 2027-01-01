import '@umstack/core/css/modal'
import '@umstack/core/css/spinner'
import '@umstack/core/css/kbd'
import '@umstack/core/css/command-palette'
import { CommandPaletteController, CommandPaletteState } from '@umstack/core'
import type { CommandItem, CommandPaletteEntry, CommandPaletteOptions } from '@umstack/core'
import { createStrokeIcon, createXIcon } from '../icons.js'
import { setAttr } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type CommandIconRenderer = (item: CommandItem) => Node | string | undefined

let nextId = 0

function parseItems(value: string | null): CommandItem[] {
  try {
    const parsed: unknown = JSON.parse(value ?? '[]')
    return Array.isArray(parsed)
      ? parsed.filter((item): item is CommandItem => item && typeof item.value === 'string' && typeof item.label === 'string')
      : []
  } catch { return [] }
}

function create<K extends keyof HTMLElementTagNameMap>(tag: K, className: string) {
  const node = document.createElement(tag)
  node.className = className
  return node
}

function setOptional(node: Element, name: string, value: string | undefined) {
  if (value === undefined) node.removeAttribute(name)
  else node.setAttribute(name, value)
}

interface CommandRow { signature: string; node: HTMLElement; active: boolean | undefined }

export class UmCommandPalette extends HTMLElement {
  static observedAttributes = ['open', 'items', 'hotkey', 'default-query', 'filter', 'locale', 'loading', 'keep-open', 'label', 'aria-label', 'placeholder', 'empty-content', 'loading-content', 'close-label', 'back-label', 'show-recent', 'max-recent', 'allow-favorites', 'recent-section-label', 'favorite-section-label', 'storage-key', 'disable-animation']

  private paletteId = `um-command-palette-${++nextId}`
  private state = new CommandPaletteState(this.paletteId)
  private controller: CommandPaletteController | undefined
  private events: AbortController | undefined
  private stopI18n: (() => void) | undefined
  private itemData: readonly CommandItem[] = []
  private customFilter: CommandPaletteOptions['filter']
  private resultsFormatter: CommandPaletteOptions['formatResults']
  private favoriteAddText: CommandPaletteOptions['favoriteAddLabel']
  private favoriteRemoveText: CommandPaletteOptions['favoriteRemoveLabel']
  private favoriteFormatter: CommandPaletteOptions['formatFavorite']
  private iconRenderer: CommandIconRenderer | undefined
  private recentList: readonly string[] | undefined
  private defaultRecentList: readonly string[] | undefined
  private favoriteList: readonly string[] | undefined
  private defaultFavoriteList: readonly string[] | undefined
  private rows = new Map<string, CommandRow>()
  private groups: { section: string; nodes: HTMLElement[] }[] = []
  private pagesBar!: HTMLElement
  private pagesSignature = ''
  private spinner!: HTMLElement
  private closeButton!: HTMLButtonElement
  private empty!: HTMLElement
  private status!: HTMLElement

  get open() { return this.hasAttribute('open') }
  set open(value: boolean) { this.toggleAttribute('open', value) }
  showModal() { this.open = true }
  close() { this.open = false }
  get items() { return [...this.itemData] }
  set items(value: readonly CommandItem[]) { this.itemData = [...value]; this.patch() }
  get filter() { return this.customFilter }
  set filter(value: CommandPaletteOptions['filter']) { this.customFilter = value; this.patch() }
  get formatResults() { return this.resultsFormatter }
  set formatResults(value: CommandPaletteOptions['formatResults']) { this.resultsFormatter = value; this.patch() }
  get favoriteAddLabel() { return this.favoriteAddText }
  set favoriteAddLabel(value: CommandPaletteOptions['favoriteAddLabel']) { this.favoriteAddText = value; this.patch() }
  get favoriteRemoveLabel() { return this.favoriteRemoveText }
  set favoriteRemoveLabel(value: CommandPaletteOptions['favoriteRemoveLabel']) { this.favoriteRemoveText = value; this.patch() }
  get formatFavorite() { return this.favoriteFormatter }
  set formatFavorite(value: CommandPaletteOptions['formatFavorite']) { this.favoriteFormatter = value; this.patch() }
  get renderIcon() { return this.iconRenderer }
  set renderIcon(value: CommandIconRenderer | undefined) { this.iconRenderer = value; this.rows.clear(); this.patch() }
  get recentValues() { return this.recentList }
  set recentValues(value: readonly string[] | undefined) { this.recentList = value ? [...value] : undefined; this.patch() }
  get defaultRecentValues() { return this.defaultRecentList }
  set defaultRecentValues(value: readonly string[] | undefined) { this.defaultRecentList = value ? [...value] : undefined; this.patch() }
  get favoriteValues() { return this.favoriteList }
  set favoriteValues(value: readonly string[] | undefined) { this.favoriteList = value ? [...value] : undefined; this.patch() }
  get defaultFavoriteValues() { return this.defaultFavoriteList }
  set defaultFavoriteValues(value: readonly string[] | undefined) { this.defaultFavoriteList = value ? [...value] : undefined; this.patch() }

  connectedCallback() {
    if (!this.controller) this.build()
    this.events?.abort()
    this.events = new AbortController()
    this.controller!.connect(this.events.signal)
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.patch())
    this.patch()
  }
  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.events?.abort()
  }
  connectedMoveCallback() {
    // A state-preserving move must leave the native dialog and its opener in place.
  }
  attributeChangedCallback(name: string, old: string | null, value: string | null) {
    if (old === value) return
    if (name === 'items') this.itemData = parseItems(value)
    this.patch()
  }

  private options(): CommandPaletteOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    const i18n = getElementI18n(this)
    return {
      items: this.itemData,
      open: this.open,
      hotkey: text('hotkey'),
      defaultQuery: text('default-query'),
      filter: this.customFilter ?? (text('filter') === 'false' ? false : undefined),
      locale: text('locale') ?? i18n.locale,
      i18n,
      loading: this.hasAttribute('loading'),
      closeOnSelect: !this.hasAttribute('keep-open'),
      label: text('aria-label') ?? text('label'),
      placeholder: text('placeholder'),
      emptyContent: text('empty-content'),
      loadingContent: text('loading-content'),
      closeLabel: text('close-label'),
      backLabel: text('back-label'),
      showRecent: this.hasAttribute('show-recent'),
      maxRecent: text('max-recent') ? Number(text('max-recent')) : undefined,
      recentValues: this.recentList,
      defaultRecentValues: this.defaultRecentList,
      allowFavorites: this.hasAttribute('allow-favorites'),
      favoriteValues: this.favoriteList,
      defaultFavoriteValues: this.defaultFavoriteList,
      recentSectionLabel: text('recent-section-label'),
      favoriteSectionLabel: text('favorite-section-label'),
      storageKey: text('storage-key'),
      favoriteAddLabel: this.favoriteAddText,
      favoriteRemoveLabel: this.favoriteRemoveText,
      formatFavorite: this.favoriteFormatter,
      formatResults: this.resultsFormatter,
      onOpenChange: open => { if (this.emit('um-open-change', { open }, true)) this.open = open },
      onQueryChange: query => { this.emit('um-query-change', { query }) },
      onPageChange: pages => { this.emit('um-page-change', { pages }) },
      onRecentChange: values => { this.emit('um-recent-change', { values }) },
      onFavoriteChange: values => { this.emit('um-favorite-change', { values }) },
      onAction: (value, item) => { this.emit('um-action', { value, item }) },
    }
  }
  private emit(name: string, detail: object, cancelable = false) {
    return this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true, cancelable }))
  }

  private build() {
    const dialog = create('dialog', 'modal command-palette')
    Object.assign(dialog.dataset, { size: 'xl', radius: 'lg', placement: 'top', shadow: 'lg', backdrop: 'opaque', scrollBehavior: 'inside' })
    const header = create('div', 'command-palette-header')
    const searchIcon = createStrokeIcon('M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15Z', 'm16 16 5 5')
    searchIcon.classList.add('command-palette-search-icon')
    const input = create('input', 'command-palette-input')
    input.type = 'text'
    input.autocomplete = 'off'
    input.setAttribute('spellcheck', 'false')
    for (const [name, value] of Object.entries({
      autocapitalize: 'off', enterkeyhint: 'go', role: 'combobox', 'aria-autocomplete': 'list', 'aria-haspopup': 'listbox',
    })) input.setAttribute(name, value)
    this.spinner = create('span', 'spinner')
    this.spinner.dataset.size = 'sm'
    this.spinner.setAttribute('aria-hidden', 'true')
    this.closeButton = create('button', 'command-palette-close')
    this.closeButton.type = 'button'
    this.closeButton.setAttribute('data-dialog-close', '')
    this.closeButton.append(createXIcon())
    header.append(searchIcon, input, this.spinner, this.closeButton)
    this.pagesBar = create('div', 'command-palette-pages')
    const list = create('div', 'command-palette-list')
    list.setAttribute('role', 'listbox')
    this.empty = create('div', 'command-palette-empty')
    this.empty.setAttribute('aria-hidden', 'true')
    this.status = create('span', 'command-palette-status')
    this.status.setAttribute('role', 'status')
    dialog.append(header, list, this.empty, this.status)
    this.append(dialog)
    this.controller = new CommandPaletteController(this.state, { dialog, input, list }, () => this.patch())
  }

  private patch() {
    if (!this.controller || !this.isConnected) return
    const options = this.options()
    const view = this.state.view(options)
    const { dialog, input, list } = this.controller.elements
    const i18n = options.i18n ?? getElementI18n(this)
    if (i18n.hasProvider) dialog.dir = i18n.direction
    else dialog.removeAttribute('dir')
    dialog.toggleAttribute('data-disable-animation', this.hasAttribute('disable-animation'))
    input.placeholder = view.placeholder
    input.setAttribute('aria-label', view.label)
    input.setAttribute('aria-controls', view.listId)
    input.setAttribute('aria-expanded', String(view.total > 0))
    this.spinner.hidden = !view.loading
    this.closeButton.setAttribute('aria-label', view.closeLabel)
    // Rebuilt only when it changed: focus may be on one of its buttons.
    const pagesSignature = JSON.stringify([view.backLabel, view.pages.map(page => [page.value, page.title])])
    if (view.pages.length > 0 && pagesSignature !== this.pagesSignature) {
      const backBtn = create('button', 'command-palette-back')
      backBtn.type = 'button'
      backBtn.setAttribute('data-command-back', '')
      backBtn.textContent = view.backLabel
      const nodes: Node[] = [backBtn]
      view.pages.forEach((page, index) => {
        const sep = document.createElement('span')
        sep.setAttribute('aria-hidden', 'true')
        sep.textContent = '/'
        nodes.push(sep)
        if (index < view.pages.length - 1) {
          const crumb = create('button', 'command-palette-crumb')
          crumb.type = 'button'
          crumb.dataset.commandCrumb = String(index + 1)
          crumb.textContent = page.title
          nodes.push(crumb)
        } else {
          const current = create('span', 'command-palette-page-current')
          current.textContent = page.title
          nodes.push(current)
        }
      })
      this.pagesSignature = pagesSignature
      this.pagesBar.replaceChildren(...nodes)
      if (!this.pagesBar.isConnected) dialog.insertBefore(this.pagesBar, list)
    } else if (!view.pages.length && this.pagesBar.isConnected) {
      this.pagesSignature = ''
      this.pagesBar.replaceChildren()
      this.pagesBar.remove()
    }
    list.id = view.listId
    list.hidden = !view.total
    list.setAttribute('aria-label', view.label)
    list.setAttribute('aria-busy', String(view.loading))
    this.empty.hidden = view.total > 0
    this.empty.textContent = view.status
    if (this.status.textContent !== view.announcement) this.status.textContent = view.announcement

    // Reuse the nodes of unchanged commands, so moving the highlight does not rebuild the list.
    const previous = this.rows
    this.rows = new Map()
    const groups = view.groups.map(({ section, entries }) => {
      const nodes = entries.map(entry => {
        const signature = JSON.stringify([entry.item, entry.shortcutKeys, entry.favorite, entry.favoriteLabel, entry.hasChildren])
        const existing = previous.get(entry.id)
        const row: CommandRow = existing?.signature === signature ? existing : { signature, node: this.createRow(entry), active: undefined }
        if (row.active !== entry.active) {
          row.active = entry.active
          row.node.setAttribute('aria-selected', String(entry.active))
          setAttr(row.node, 'data-active', entry.active ? 'true' : null)
        }
        this.rows.set(entry.id, row)
        return row.node
      })
      return { section, nodes }
    })
    const shown = this.groups
    this.groups = groups
    const unchanged = shown.length === groups.length && groups.every(({ section, nodes }, index) => {
      const group = shown[index]!
      return group.section === section && group.nodes.length === nodes.length && nodes.every((node, position) =>
        node === group.nodes[position] && node.parentElement?.parentElement === list)
    })
    if (!unchanged) {
      list.replaceChildren(...groups.map(({ section, nodes }) => {
        const group = create('div', 'command-palette-group')
        if (section) {
          group.setAttribute('role', 'group')
          group.setAttribute('aria-label', section)
          const heading = create('div', 'command-palette-heading')
          heading.setAttribute('aria-hidden', 'true')
          heading.textContent = section
          group.append(heading)
        }
        group.append(...nodes)
        return group
      }))
    }
    setOptional(input, 'aria-activedescendant', view.active?.id)
    setOptional(input, 'aria-keyshortcuts', view.favoriteShortcut)
    this.controller.commit(options)
  }

  private createRow(entry: CommandPaletteEntry) {
    const { item } = entry
    const node = create('div', 'command-palette-item')
    node.id = entry.id
    node.setAttribute('role', 'option')
    setOptional(node, 'aria-describedby', entry.descriptionId)
    setOptional(node, 'aria-keyshortcuts', entry.ariaKeyShortcuts)
    node.setAttribute('aria-disabled', String(entry.disabled))
    if (entry.disabled) node.dataset.disabled = 'true'
    const icon = this.iconRenderer?.(item) ?? (item.icon ? createStrokeIcon(item.icon) : undefined)
    if (icon) {
      const slot = create('span', 'command-palette-icon')
      slot.setAttribute('aria-hidden', 'true')
      slot.append(icon)
      node.append(slot)
    }
    const content = create('span', 'command-palette-content')
    const label = create('span', 'command-palette-label')
    label.textContent = item.label
    content.append(label)
    if (entry.descriptionId) {
      const description = create('span', 'command-palette-description')
      description.id = entry.descriptionId
      description.setAttribute('aria-hidden', 'true')
      description.textContent = item.description!
      content.append(description)
    }
    node.append(content)
    if (entry.shortcutKeys.length) {
      const shortcut = create('span', 'command-palette-shortcut')
      shortcut.setAttribute('aria-hidden', 'true')
      shortcut.append(...entry.shortcutKeys.map(key => {
        const kbd = create('kbd', 'kbd')
        kbd.dataset.size = 'sm'
        kbd.textContent = key
        return kbd
      }))
      node.append(shortcut)
    }
    if (entry.favoriteLabel) {
      const fav = create('button', 'command-palette-favorite')
      fav.type = 'button'
      fav.dataset.commandFavorite = item.value
      fav.tabIndex = -1
      fav.setAttribute('aria-hidden', 'true')
      if (entry.favorite) fav.dataset.favorite = 'true'
      fav.title = entry.favoriteLabel
      const star = createStrokeIcon('M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z')
      if (entry.favorite) star.setAttribute('fill', 'currentColor')
      fav.append(star)
      node.append(fav)
    }
    if (entry.hasChildren) {
      const chevron = create('span', 'command-palette-chevron')
      chevron.setAttribute('aria-hidden', 'true')
      const icon = createStrokeIcon('m9 18 6-6-6-6')
      icon.classList.add('um-mirror-rtl')
      chevron.append(icon)
      node.append(chevron)
    }
    return node
  }
}
