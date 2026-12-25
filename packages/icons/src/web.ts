import { createIconElement } from './render.js'
import type { IconDefinition, IconRenderOptions } from './types.js'

const registry = new Map<string, IconDefinition>()

/**
 * Register only the icons your application uses so bundlers can tree-shake unused icons.
 */
export function registerIcons(icons: readonly IconDefinition[]): void {
  for (const icon of icons) registry.set(icon.name, icon)
}

export function getRegisteredIcon(name: string): IconDefinition | undefined {
  return registry.get(name)
}

export class UmIcon extends HTMLElement {
  static observedAttributes = ['name', 'size', 'stroke-width', 'label', 'mirror-rtl']

  private customIcon: IconDefinition | undefined

  get icon(): IconDefinition | undefined {
    return this.customIcon
  }

  set icon(value: IconDefinition | undefined) {
    this.customIcon = value
    if (this.isConnected) this.render()
  }

  connectedCallback() {
    this.style.display = 'inline-flex'
    this.style.alignItems = 'center'
    this.style.justifyContent = 'center'
    this.render()
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render()
  }

  private render() {
    const name = this.getAttribute('name') ?? ''
    const definition = this.customIcon ?? registry.get(name)
    if (!definition) {
      this.replaceChildren()
      return
    }
    const rawStroke = this.getAttribute('stroke-width')
    const strokeWidth = rawStroke !== null && rawStroke !== '' ? Number(rawStroke) : undefined
    const options: IconRenderOptions = {
      size: this.getAttribute('size') ?? undefined,
      strokeWidth: Number.isFinite(strokeWidth) ? strokeWidth : undefined,
      label: this.getAttribute('label') ?? undefined,
      mirrorRtl: this.getAttribute('mirror-rtl') !== 'false',
    }
    this.replaceChildren(createIconElement(definition, options, this.ownerDocument))
  }
}

export function registerUmIcon(tagName = 'um-icon'): void {
  if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
    customElements.define(tagName, UmIcon)
  }
}
