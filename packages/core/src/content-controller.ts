import { h, viewAttributes, viewChildren } from './view.js'
import type { View, ViewContent, ViewElement } from './view.js'
import { ViewController } from './view-controller.js'

let instances = 0

/** A press with Ctrl, Alt, or Cmd belongs to the browser, and one inside an input method belongs to the text. */
export function isPlainKey(event: KeyboardEvent): boolean {
  return !event.defaultPrevented && !event.isComposing && !event.ctrlKey && !event.altKey && !event.metaKey
}

/** The closest element with the attribute around the target of an event. */
export function eventElement(event: Event, attribute: string): HTMLElement | null {
  return event.target instanceof Element ? event.target.closest<HTMLElement>(`[${attribute}]`) : null
}

/** What diagrams and tables share besides the view: an accessible name, a live region, and generated ids. */
export abstract class ContentController<Options> extends ViewController<Options> {
  private announcement = ''
  private expected: { message: string; accepted: () => boolean } | undefined
  /** Accessible name written by this controller, not by the adapter or its consumer. */
  private ownName: string | undefined
  /** Prefix for generated ids. Missing until the element is live, so server markup stays the same for every request. */
  protected idPrefix: string | undefined

  protected abstract content(): ViewContent
  /** Attributes on the element itself. */
  protected rootAttributes(): Record<string, string | undefined> { return {} }
  /** Reads changed data into the state before `content()` runs. */
  protected prepare(): void {}

  protected get options(): Options { return this.readOptions() }

  override connect(): void {
    if (this.root) this.idPrefix ??= `um-view-${++instances}`
    super.connect()
  }

  view(): View {
    this.prepare()
    if (this.expected?.accepted()) this.announce(this.expected.message)
    // The content first: the name it reads from the root is still the one that is written there.
    const children = viewChildren(this.content())
    return { attributes: viewAttributes(this.rootAttributes()), children }
  }

  /** Text of the live region. It is spoken when it changes. */
  protected statusView(className: string): ViewElement {
    return h('p', { class: className, role: 'status', 'aria-live': 'polite' }, this.announcement)
  }
  protected announce(message: string): void {
    this.expected = undefined
    this.announcement = message
  }
  /** Says the message only once the change is visible. The owner of a controlled value may refuse it. */
  protected announceOnce(accepted: () => boolean, message: string): void { this.expected = { message, accepted } }

  /** Name attributes for the main element inside. An `aria-labelledby` of the consumer wins. */
  protected name(label: string | undefined, fallback: string): { 'aria-label'?: string; 'aria-labelledby'?: string } {
    const labelledby = this.root?.getAttribute('aria-labelledby')
    if (labelledby) return { 'aria-labelledby': labelledby }
    const given = this.root?.getAttribute('aria-label')
    return { 'aria-label': label ?? (given && given !== this.ownName ? given : fallback) }
  }
  /** The same name for the element itself, for use in `rootAttributes()`. */
  protected rootName(label: string | undefined, fallback: string): Record<string, string | undefined> {
    const name = this.name(label, fallback)['aria-label']
    // On a server the adapter writes the name. A fallback from here would look like a name from the consumer.
    if (name === undefined || !this.root) return {}
    if (this.root.getAttribute('aria-label') !== name) this.ownName = name
    return { 'aria-label': name }
  }

  protected findBy<Element extends HTMLElement>(attribute: string, value?: string): Element | null {
    const matches = this.root?.querySelectorAll<Element>(`[${attribute}]`) ?? []
    for (const element of matches) if (value === undefined || element.getAttribute(attribute) === value) return element
    return null
  }
}
