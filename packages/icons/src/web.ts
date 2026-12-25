import { createIconElement } from './render.js'
import type { IconDefinition, IconRenderOptions } from './types.js'

const registry = new Map<string, IconDefinition>()
/** Elements on the page that wait for an icon with their name. */
const waiting = new Set<UmIcon>()

/**
 * Register only the icons your application uses so bundlers can tree-shake unused icons.
 * Elements that are already on the page show their icon as soon as it is registered.
 */
export function registerIcons(icons: readonly IconDefinition[]): void {
  for (const icon of icons) registry.set(icon.name, icon)
  for (const element of [...waiting]) element.update()
}

export function getRegisteredIcon(name: string): IconDefinition | undefined {
  return registry.get(name)
}

/** A server has no `HTMLElement`. The import must still work there. */
const ElementBase = typeof HTMLElement === 'undefined' ? class {} as typeof HTMLElement : HTMLElement

export class UmIcon extends ElementBase {
  static observedAttributes = ['name', 'size', 'stroke-width', 'label', 'mirror-rtl']

  private customIcon: IconDefinition | undefined

  get icon(): IconDefinition | undefined {
    return this.customIcon
  }

  set icon(value: IconDefinition | undefined) {
    this.customIcon = value
    this.update()
  }

  connectedCallback() {
    // A value that was set before the element was defined hides the accessor.
    if (Object.hasOwn(this, 'icon')) {
      const value = this.icon
      delete (this as { icon?: IconDefinition }).icon
      this.icon = value
    }
    this.style.display ||= 'inline-flex'
    this.style.alignItems ||= 'center'
    this.style.justifyContent ||= 'center'
    this.update()
  }

  disconnectedCallback() {
    waiting.delete(this)
  }

  attributeChangedCallback() {
    this.update()
  }

  update(): void {
    if (!this.isConnected) return
    const name = this.getAttribute('name') ?? ''
    const definition = this.customIcon ?? registry.get(name)
    if (definition) waiting.delete(this)
    else {
      waiting.add(this)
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
    // A class can have only one tag name.
    customElements.define(tagName, customElements.getName(UmIcon) ? class extends UmIcon {} : UmIcon)
  }
}
