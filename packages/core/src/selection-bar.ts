import { Announcer } from './announcer.js'
import { isEditable } from './editable.js'
import type { I18nContextValue } from './i18n/context.js'
import { englishI18n } from './i18n/labels.js'
import { xIcon } from './icons.js'
import { createButton, createStrokeIcon, FocusOrigin, KeyedContent, returnFocus, setText } from './overlay-parts.js'
import { hasOpenAutoPopover, isEscapeRequest, topLayerIn } from './overlay-stack.js'
import type { SemanticColor } from './types.js'

export interface SelectionBarAction {
  id: string
  label: string
  color?: SemanticColor
  disabled?: boolean
}

export interface SelectionBarOptions {
  /** Number of selected rows. The bar is visible when `count > 0` unless `open` says otherwise. */
  count: number
  /** Number of rows that can be selected. With `onSelectAll`, a "Select all" button appears below this number. */
  total?: number
  open?: boolean
  placement?: 'bottom' | 'top' | 'inline'
  label?: string
  /** Visible and spoken text for the number of selected rows. */
  formatCount?: (count: number, total?: number) => string
  clearLabel?: string
  selectAllLabel?: string
  actions?: readonly SelectionBarAction[]
  dismissOnEscape?: boolean
  disableAnimation?: boolean
  onAction?: (id: string, action: SelectionBarAction) => void
  onClear?: () => void
  onSelectAll?: () => void
  /** Texts of the page's locale provider. The text options win over it. */
  i18n?: I18nContextValue
}

/** A bar with actions for the selected rows. */
export class SelectionBarController {
  private events: AbortController | undefined
  private announcer: Announcer | undefined
  private origin: FocusOrigin | undefined
  private open = false
  private spoken = ''
  private language: I18nContextValue | undefined

  private countBadge!: HTMLSpanElement
  private countText!: HTMLSpanElement
  private selectAllBtn!: HTMLButtonElement
  private actionsList!: HTMLDivElement
  private actionButtons!: KeyedContent
  private clearBtn!: HTMLButtonElement

  constructor(
    readonly root: HTMLElement,
    private readOptions: () => SelectionBarOptions,
  ) {}

  connect() {
    this.disconnect()
    this.events = new AbortController()
    const { signal } = this.events
    this.build()
    this.announcer = new Announcer()
    this.origin = new FocusOrigin(this.root, signal)
    this.clearBtn.addEventListener('click', () => this.readOptions().onClear?.(), { signal })
    this.selectAllBtn.addEventListener('click', () => this.readOptions().onSelectAll?.(), { signal })
    this.actionsList.addEventListener('click', event => {
      const id = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-selection-action]')?.dataset.selectionAction : undefined
      const options = this.readOptions()
      const action = options.actions?.find(item => item.id === id)
      if (action && !action.disabled) options.onAction?.(action.id, action)
    }, { signal })
    this.root.ownerDocument.addEventListener('keydown', event => {
      const options = this.readOptions()
      if (!this.open || options.dismissOnEscape === false || !isEscapeRequest(event) || !this.ownsEscape(event)) return
      event.preventDefault()
      options.onClear?.()
    }, { signal })
    this.sync()
  }

  disconnect() {
    this.events?.abort()
    this.events = undefined
    this.announcer?.dispose()
    this.announcer = undefined
    this.open = false
    this.spoken = ''
  }

  sync() {
    if (!this.events) return
    const { root } = this
    const options = this.readOptions()
    const { t } = options.i18n ?? englishI18n
    const count = Math.max(0, Math.floor(options.count || 0))
    const open = options.open ?? count > 0
    const text = options.formatCount?.(count, options.total)
      ?? (options.total === undefined
        ? t('selectionBar.count', '{count} selected', { count })
        : t('selectionBar.countOfTotal', '{count} of {total} selected', { count, total: options.total }))

    root.setAttribute('role', 'region')
    root.setAttribute('aria-label', options.label || t('selectionBar.label', 'Selection actions'))
    root.dataset.placement = options.placement ?? 'bottom'
    root.toggleAttribute('data-disable-animation', Boolean(options.disableAnimation))
    setText(this.countBadge, String(count))
    setText(this.countText, text)

    this.selectAllBtn.hidden = !options.onSelectAll || options.total === undefined || count >= options.total
    setText(this.selectAllBtn, options.selectAllLabel || t('selectionBar.selectAll', 'Select all'))
    this.clearBtn.hidden = !options.onClear
    this.clearBtn.setAttribute('aria-label', options.clearLabel || t('selectionBar.clear', 'Clear selection'))
    this.clearBtn.title = options.clearLabel || t('selectionBar.clear', 'Clear selection')

    const actions = options.actions ?? []
    this.actionsList.hidden = actions.length === 0
    this.actionButtons.render(actions.map(({ id, label, color, disabled }) => [id, label, color, disabled]), () => actions.map(action => {
      const button = createButton(root.ownerDocument, 'selection-bar-action')
      button.dataset.selectionAction = button.dataset.focusKey = action.id
      if (action.color) button.dataset.color = action.color
      button.disabled = Boolean(action.disabled)
      button.textContent = action.label
      return button
    }))

    if (this.open && !open) returnFocus(root, this.origin?.element)
    this.open = open
    root.hidden = !open
    const spoken = open ? text : ''
    // A new language changes the words, not the selection.
    const translated = this.spoken !== '' && options.i18n !== this.language
    this.language = options.i18n
    if (spoken && spoken !== this.spoken && !translated) this.announcer?.announce(spoken)
    this.spoken = spoken
  }

  /** Escape clears the selection only when nothing else on the page has a use for it. */
  private ownsEscape(event: KeyboardEvent) {
    const doc = this.root.ownerDocument
    const dialog = this.root.closest('dialog')
    const target = event.target instanceof Element ? event.target : null
    if (isEditable(event) || target?.closest('dialog') !== dialog) return false
    return !topLayerIn(doc, dialog) && !hasOpenAutoPopover(doc.documentElement)
      && (dialog !== null || !doc.querySelector('dialog[open][aria-modal="true"]'))
  }

  private build() {
    const { root } = this
    const doc = root.ownerDocument
    root.querySelector('.selection-bar-chrome')?.remove()
    root.querySelector('.selection-bar-clear')?.remove()

    const summary = doc.createElement('div')
    summary.className = 'selection-bar-summary'
    this.countBadge = doc.createElement('span')
    this.countBadge.className = 'selection-bar-count'
    this.countBadge.setAttribute('aria-hidden', 'true')
    this.countText = doc.createElement('span')
    this.countText.className = 'selection-bar-label'
    this.selectAllBtn = createButton(doc, 'selection-bar-select-all')
    summary.append(this.countBadge, this.countText, this.selectAllBtn)

    this.actionsList = doc.createElement('div')
    this.actionsList.className = 'selection-bar-actions'
    this.actionButtons = new KeyedContent(this.actionsList)

    const chrome = doc.createElement('div')
    chrome.className = 'selection-bar-chrome'
    chrome.append(summary, this.actionsList)
    this.clearBtn = createButton(doc, 'selection-bar-clear')
    this.clearBtn.append(createStrokeIcon(doc, xIcon))
    // The application's own actions, when present, stay between the two.
    root.prepend(chrome)
    root.append(this.clearBtn)
  }
}
