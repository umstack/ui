import type { I18nContextValue } from './i18n/context.js'
import { viewAttributes } from './view.js'
import type { View, ViewInput } from './view.js'
import { ViewController } from './view-controller.js'

let instances = 0

export interface SlotOptions {
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
}

/** Writes some attributes of an element that a framework renders. `undefined` removes one. Other styles stay. */
export function writeAttributes(element: HTMLElement, { style, ...input }: ViewInput): void {
  for (const [name, value] of Object.entries(style ?? {})) {
    if (element.style.getPropertyValue(name) !== String(value)) element.style.setProperty(name, String(value))
  }
  const attributes = viewAttributes(input)
  for (const name of Object.keys(input)) {
    const value = attributes[name]
    if (value === undefined) element.removeAttribute(name)
    else if (element.getAttribute(name) !== (value === true ? '' : value)) element.setAttribute(name, value === true ? '' : value)
  }
}

/**
 * Shared life of the components that wrap content of the application. An adapter renders the parts, by their class
 * names, with the content inside. The controller adds state and behavior to the parts and never changes the content.
 */
export abstract class SlotController<Options extends SlotOptions> extends ViewController<Options> {
  protected readonly idPrefix = this.root && `um-slot-${++instances}`

  protected get options(): Options { return this.readOptions() }
  /** Attributes on the element itself. A server writes them too. */
  protected abstract rootAttributes(): ViewInput
  /** Writes the state on the parts. */
  protected abstract override updated(): void

  view(): View { return { attributes: viewAttributes(this.rootAttributes()), children: [] } }

  protected override render(): void {
    if (!this.root || !this.connected) return
    writeAttributes(this.root, this.rootAttributes())
    this.updated()
  }

  /** A part of this component, and not of the same component inside its content. */
  protected part(className: string): HTMLElement | null {
    for (const child of this.root?.children ?? []) if (child.classList.contains(className)) return child as HTMLElement
    return null
  }
}
