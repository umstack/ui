import '@umstack/core/css/split-tabs'
import {
  isPresetSplitBreakpoint,
  observeSplitTabsMode,
  splitTabsFocusedSide,
  splitTabsNextSide,
  splitTabsPreset,
  splitTabsStyle,
  type ContainerBreakpoint,
  type SplitSide,
  type SplitTabsMode,
} from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { ContainerBreakpoint, SplitSide, SplitTabsMode, SplitTabsOptions } from '@umstack/core'

function applyStyleProps(element: HTMLElement, styles: Record<string, string | undefined>) {
  for (const [name, value] of Object.entries(styles)) {
    if (value === undefined) element.style.removeProperty(name)
    else element.style.setProperty(name, value)
  }
}

export class UmSplitTabs extends HTMLElement {
  static observedAttributes = [
    'start-label',
    'end-label',
    'label',
    'breakpoint',
    'ratio',
    'gap',
    'active-side',
    'default-active-side',
  ]

  private root: HTMLDivElement | undefined
  private tablist: HTMLDivElement | undefined
  private startTab: HTMLButtonElement | undefined
  private endTab: HTMLButtonElement | undefined
  private panels: HTMLDivElement | undefined
  private startPanel: HTMLElement | undefined
  private endPanel: HTMLElement | undefined
  private stopI18n: (() => void) | undefined
  private mutationObserver: MutationObserver | undefined
  private stopResize: (() => void) | undefined
  private internalSide: SplitSide = 'start'
  private mode: SplitTabsMode | undefined
  private uid = `um-split-${Math.random().toString(36).slice(2, 9)}`

  connectedCallback() {
    if (!this.root) {
      if (this.getAttribute('default-active-side') === 'end') this.internalSide = 'end'
      this.root = document.createElement('div')
      this.root.className = 'split-tabs'

      this.tablist = document.createElement('div')
      this.tablist.className = 'split-tabs-tablist'
      this.tablist.setAttribute('role', 'tablist')
      this.tablist.addEventListener('keydown', event => this.onTablistKeyDown(event))

      this.startTab = document.createElement('button')
      this.startTab.type = 'button'
      this.startTab.className = 'split-tabs-tab'
      this.startTab.id = `${this.uid}-tab-start`
      this.startTab.setAttribute('role', 'tab')
      this.startTab.setAttribute('aria-controls', `${this.uid}-panel-start`)
      this.startTab.addEventListener('click', () => this.selectSide('start'))

      this.endTab = document.createElement('button')
      this.endTab.type = 'button'
      this.endTab.className = 'split-tabs-tab'
      this.endTab.id = `${this.uid}-tab-end`
      this.endTab.setAttribute('role', 'tab')
      this.endTab.setAttribute('aria-controls', `${this.uid}-panel-end`)
      this.endTab.addEventListener('click', () => this.selectSide('end'))

      this.tablist.append(this.startTab, this.endTab)

      this.panels = document.createElement('div')
      this.panels.className = 'split-tabs-panels'

      this.startPanel = document.createElement('section')
      this.startPanel.className = 'split-tabs-panel'
      this.startPanel.id = `${this.uid}-panel-start`
      this.startPanel.dataset.side = 'start'

      this.endPanel = document.createElement('section')
      this.endPanel.className = 'split-tabs-panel'
      this.endPanel.id = `${this.uid}-panel-end`
      this.endPanel.dataset.side = 'end'

      this.panels.append(this.startPanel, this.endPanel)
      this.root.append(this.tablist, this.panels)
      this.append(this.root)
    } else if (this.root.parentNode !== this) {
      this.append(this.root)
    }

    this.mutationObserver?.disconnect()
    this.mutationObserver = new MutationObserver(() => this.adopt())
    this.mutationObserver.observe(this, { childList: true })
    this.adopt()
    this.patch()
    this.observeMode(this.root)
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.patch())
  }

  private observeMode(root: HTMLElement) {
    this.stopResize?.()
    this.stopResize = observeSplitTabsMode(
      root,
      () => this.parsedBreakpoint(),
      mode => {
        const focused = mode === 'tabs' ? splitTabsFocusedSide(root) : undefined
        if (focused) this.selectSide(focused)
        this.mode = mode
        this.patch()
        this.dispatchEvent(new CustomEvent('um-mode-change', {
          bubbles: true,
          composed: true,
          detail: { mode },
        }))
      },
    )
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.mutationObserver?.disconnect()
    this.stopResize?.()
    this.stopResize = undefined
  }

  attributeChangedCallback(name: string) {
    if (!this.isConnected || !this.root) return
    this.patch()
    if (name === 'breakpoint') this.observeMode(this.root)
  }

  private adopt() {
    if (!this.root || !this.startPanel || !this.endPanel) return
    for (const node of [...this.childNodes]) {
      if (node === this.root) continue
      if (node instanceof Element && node.getAttribute('slot') === 'end') {
        this.endPanel.append(node)
      } else {
        this.startPanel.append(node)
      }
    }
  }

  private parsedBreakpoint(): ContainerBreakpoint | number | undefined {
    const raw = this.getAttribute('breakpoint')
    if (!raw) return undefined
    if (isPresetSplitBreakpoint(raw)) return raw
    const num = Number(raw)
    return Number.isFinite(num) ? num : undefined
  }

  private currentSide(): SplitSide {
    const controlled = this.getAttribute('active-side')
    if (controlled === 'start' || controlled === 'end') return controlled
    return this.internalSide
  }

  private selectSide(next: SplitSide, focusTab = false) {
    const prev = this.currentSide()
    if (!this.hasAttribute('active-side')) {
      this.internalSide = next
    }
    this.patch()
    if (focusTab) {
      (next === 'start' ? this.startTab : this.endTab)?.focus()
    }
    if (next !== prev) {
      this.dispatchEvent(new CustomEvent('um-change', {
        bubbles: true,
        composed: true,
        detail: { activeSide: next },
      }))
    }
  }

  private onTablistKeyDown(event: KeyboardEvent) {
    if (!this.tablist) return
    const next = splitTabsNextSide(this.currentSide(), event, this.tablist)
    if (!next) return
    event.preventDefault()
    this.selectSide(next, true)
  }

  private patch() {
    if (!this.root || !this.tablist || !this.startTab || !this.endTab || !this.startPanel || !this.endPanel) return
    const activeSide = this.currentSide()
    const i18n = getElementI18n(this)
    const startLabel = this.getAttribute('start-label') ?? i18n.t('splitTabs.start', 'Start')
    const endLabel = this.getAttribute('end-label') ?? i18n.t('splitTabs.end', 'End')
    const label = this.getAttribute('label') ?? i18n.t('splitTabs.label', 'Panels')
    const preset = splitTabsPreset(this.parsedBreakpoint())

    if (preset) this.root.dataset.breakpoint = preset
    else delete this.root.dataset.breakpoint

    if (this.mode) this.root.dataset.mode = this.mode
    else delete this.root.dataset.mode

    applyStyleProps(this.root, splitTabsStyle({
      ratio: this.getAttribute('ratio') ?? undefined,
      gap: this.getAttribute('gap') ?? undefined,
    }))

    this.tablist.setAttribute('aria-label', label)
    this.startTab.textContent = startLabel
    this.endTab.textContent = endLabel

    const startSelected = activeSide === 'start'
    this.startTab.setAttribute('aria-selected', String(startSelected))
    this.startTab.tabIndex = startSelected ? 0 : -1
    this.endTab.setAttribute('aria-selected', String(!startSelected))
    this.endTab.tabIndex = startSelected ? -1 : 0

    const isTabs = this.mode === 'tabs'
    this.startPanel.setAttribute('role', isTabs ? 'tabpanel' : 'region')
    this.endPanel.setAttribute('role', isTabs ? 'tabpanel' : 'region')
    if (isTabs) {
      this.startPanel.setAttribute('aria-labelledby', this.startTab.id)
      this.endPanel.setAttribute('aria-labelledby', this.endTab.id)
      this.startPanel.removeAttribute('aria-label')
      this.endPanel.removeAttribute('aria-label')
    } else {
      this.startPanel.setAttribute('aria-label', startLabel)
      this.endPanel.setAttribute('aria-label', endLabel)
      this.startPanel.removeAttribute('aria-labelledby')
      this.endPanel.removeAttribute('aria-labelledby')
    }

    if (startSelected) {
      delete this.startPanel.dataset.inactive
      this.endPanel.dataset.inactive = 'true'
    } else {
      this.startPanel.dataset.inactive = 'true'
      delete this.endPanel.dataset.inactive
    }
    this.startPanel.hidden = isTabs && !startSelected
    this.endPanel.hidden = isTabs && startSelected
  }
}
