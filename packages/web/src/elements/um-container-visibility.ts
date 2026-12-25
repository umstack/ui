import '@umstack/core/css/container-visibility'
import {
  observeContainerVisibility,
  usesCustomContainerRange,
  type ContainerBreakpoint,
  type ContainerVisibilityOptions,
} from '@umstack/core'

export type { ContainerBreakpoint, ContainerVisibilityMode, ContainerVisibilityOptions } from '@umstack/core'

const BREAKPOINTS = new Set<string>(['xs', 'sm', 'md', 'lg', 'xl'])

function parseNumberAttr(value: string | null): number | undefined {
  if (value === null || value.trim() === '') return undefined
  const num = Number(value)
  return Number.isFinite(num) ? num : undefined
}

export class UmContainerVisibility extends HTMLElement {
  static observedAttributes = ['above', 'below', 'min-width', 'max-width', 'mode', 'default-visible']

  private root: HTMLDivElement | undefined
  private content: HTMLDivElement | undefined
  private mutationObserver: MutationObserver | undefined
  private stopResize: (() => void) | undefined

  connectedCallback() {
    if (!this.root) {
      this.root = document.createElement('div')
      this.root.className = 'container-visibility'
      this.content = document.createElement('div')
      this.content.className = 'container-visibility-content'
      this.root.append(this.content)
      this.append(this.root)
    } else if (this.root.parentNode !== this) {
      this.append(this.root)
    }
    this.mutationObserver?.disconnect()
    this.mutationObserver = new MutationObserver(() => this.adopt())
    this.mutationObserver.observe(this, { childList: true })
    this.adopt()
    this.patch()
    this.bindObserver()
  }

  disconnectedCallback() {
    this.mutationObserver?.disconnect()
    this.stopResize?.()
    this.stopResize = undefined
  }

  attributeChangedCallback() {
    if (!this.isConnected || !this.root) return
    this.patch()
    this.bindObserver()
  }

  private adopt() {
    if (!this.root || !this.content) return
    for (const node of [...this.childNodes]) {
      if (node !== this.root) this.content.append(node)
    }
  }

  private currentOptions(): ContainerVisibilityOptions {
    const above = this.getAttribute('above')
    const below = this.getAttribute('below')
    const mode = this.getAttribute('mode')
    const defaultVisibleAttr = this.getAttribute('default-visible')
    return {
      above: above && BREAKPOINTS.has(above) ? (above as ContainerBreakpoint) : undefined,
      below: below && BREAKPOINTS.has(below) ? (below as ContainerBreakpoint) : undefined,
      minWidth: parseNumberAttr(this.getAttribute('min-width')),
      maxWidth: parseNumberAttr(this.getAttribute('max-width')),
      mode: mode === 'hide' ? 'hide' : 'show',
      defaultVisible: defaultVisibleAttr === 'false' ? false : true,
    }
  }

  private patch() {
    if (!this.root || !this.content) return
    const opts = this.currentOptions()
    if (opts.above) this.root.dataset.above = opts.above
    else delete this.root.dataset.above
    if (opts.below) this.root.dataset.below = opts.below
    else delete this.root.dataset.below
    if (opts.mode === 'hide') this.root.dataset.mode = 'hide'
    else delete this.root.dataset.mode

    const custom = usesCustomContainerRange(opts)
    if (custom) {
      this.root.dataset.customRange = ''
      this.content.hidden = opts.defaultVisible === false
    } else {
      delete this.root.dataset.customRange
      this.content.hidden = false
    }
  }

  private bindObserver() {
    this.stopResize?.()
    this.stopResize = undefined
    if (!this.root || !this.content) return
    const opts = this.currentOptions()
    const custom = usesCustomContainerRange(opts)
    this.stopResize = observeContainerVisibility(
      this.root,
      () => this.currentOptions(),
      (visible, width) => {
        if (custom && this.content) {
          this.content.hidden = !visible
        }
        if (this.root) this.root.dataset.visible = visible ? 'true' : 'false'
        this.dispatchEvent(new CustomEvent('um-visibility-change', {
          bubbles: true,
          composed: true,
          detail: { visible, width },
        }))
      },
    )
  }
}
