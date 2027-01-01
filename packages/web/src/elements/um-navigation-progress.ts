import {
  NavigationProgressController,
  type NavigationApiLike,
  type NavigationProgressOptions,
  type NavigationProgressPosition,
  type NavigationProgressSnapshot,
  type SemanticColor,
} from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/navigation-progress'

export type {
  NavigationApiLike,
  NavigationProgressOptions,
  NavigationProgressPosition,
  NavigationProgressSnapshot,
}

export class UmNavigationProgress extends HTMLElement {
  static observedAttributes = ['active', 'value', 'use-navigation-api', 'delay', 'position', 'color', 'label']

  private _navigation: NavigationApiLike | null | undefined
  private _root: HTMLDivElement | undefined
  private _bar: HTMLDivElement | undefined
  private _controller: NavigationProgressController | undefined
  private _stopI18n: (() => void) | undefined

  get navigation(): NavigationApiLike | null | undefined {
    return this._navigation
  }

  set navigation(target: NavigationApiLike | null | undefined) {
    this._navigation = target
    if (this._controller) this._controller.update(this._options())
  }

  start(): void { this._controller?.start() }
  set(value: number): void { this._controller?.set(value) }
  done(): void { this._controller?.done() }
  reset(): void { this._controller?.reset() }

  connectedCallback() {
    if (!this._root) {
      const root = document.createElement('div')
      root.className = 'navigation-progress'
      root.setAttribute('role', 'progressbar')
      root.setAttribute('aria-valuemin', '0')
      root.setAttribute('aria-valuemax', '100')
      const bar = document.createElement('div')
      bar.className = 'navigation-progress-bar'
      root.appendChild(bar)
      this._root = root
      this._bar = bar
      this.replaceChildren(root)
    }
    this._patchMeta()
    this._controller?.disconnect()
    this._controller = new NavigationProgressController(this._options(), snap => this._paint(snap))
    this._controller.connect()
    this._paint(this._controller.snapshot)
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._patchMeta())
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._controller?.disconnect()
    this._controller = undefined
  }

  attributeChangedCallback() {
    if (!this.isConnected || !this._root) return
    this._patchMeta()
    this._controller?.update(this._options())
    if (this._controller) this._paint(this._controller.snapshot)
  }

  private _options(): NavigationProgressOptions {
    const rawValue = this.getAttribute('value')
    const rawDelay = this.getAttribute('delay')
    const activeAttr = this.getAttribute('active')
    return {
      active: activeAttr === null ? undefined : activeAttr !== 'false',
      value: rawValue !== null && rawValue !== '' && Number.isFinite(Number(rawValue)) ? Number(rawValue) : undefined,
      useNavigationApi: this.getAttribute('use-navigation-api') !== 'false',
      delay: rawDelay !== null && rawDelay !== '' && Number.isFinite(Number(rawDelay)) ? Number(rawDelay) : undefined,
      position: (this.getAttribute('position') as NavigationProgressPosition | null) ?? 'fixed',
      color: (this.getAttribute('color') as SemanticColor | null) ?? 'primary',
      label: this._name,
      navigation: this._navigation,
    }
  }

  private get _name(): string {
    return this.getAttribute('label') || getElementI18n(this).t('navigation.pageLoading', 'Page loading')
  }

  private _patchMeta() {
    const root = this._root!
    root.setAttribute('aria-label', this._name)
    root.dataset.position = this.getAttribute('position') || 'fixed'
    root.dataset.color = this.getAttribute('color') || 'primary'
  }

  private _paint(snap: NavigationProgressSnapshot) {
    if (!this._root || !this._bar) return
    if (snap.visible) this._root.dataset.visible = 'true'
    else delete this._root.dataset.visible
    this._root.setAttribute('aria-valuenow', String(snap.value))
    this._root.setAttribute('aria-hidden', snap.visible ? 'false' : 'true')
    this._bar.style.setProperty('--navigation-progress-scale', String(snap.value / 100))
  }
}
