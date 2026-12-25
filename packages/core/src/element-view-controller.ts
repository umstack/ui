import { patchView, viewToHtml } from './element-view.js'
import type { ViewContent } from './element-view.js'

let instances = 0

/** What a server can send before any script runs. */
export interface ServerView {
  /** Content of the element. Every text and address in it is already escaped. */
  html: string
  /** `data-*` and state attributes of the element itself, which its styles need. */
  attributes: Record<string, string>
}

/** A press with Ctrl, Alt, or Cmd belongs to the browser, and one inside an input method belongs to the text. */
export function isPlainKey(event: KeyboardEvent): boolean {
  return !event.defaultPrevented && !event.isComposing && !event.ctrlKey && !event.altKey && !event.metaKey
}

/**
 * Owns the content of one element that an adapter renders and names. `content()` describes the elements for the current
 * options and state, and this class keeps the document equal to that description without rebuilding what is still there.
 * State survives disconnect() and connect().
 */
export abstract class ViewController<Options> {
  private abort: AbortController | undefined
  private announcement = ''
  private expected: { message: string; accepted: () => boolean } | undefined
  /** Accessible name written by this controller, not by the adapter or its consumer. */
  private ownName: string | undefined
  /** Prefix for generated ids. Missing until the element is live, so server markup stays the same for every request. */
  protected idPrefix: string | undefined

  /** `root` is null on a server, where only `server()` is used. */
  constructor(protected readonly root: HTMLElement | null, private readonly readOptions: () => Options) {}

  protected abstract content(): ViewContent
  protected abstract listen(root: HTMLElement, signal: AbortSignal): void
  /** Attributes on the element itself. A missing value removes the attribute. */
  protected rootAttributes(): Record<string, string | undefined> { return {} }
  /** Reads changed data into the state before `content()` runs. */
  protected prepare(): void {}
  /** Where focus goes when the focused control left the page. */
  protected fallbackFocus(_lost: HTMLElement): HTMLElement | null { return null }

  protected get options(): Options { return this.readOptions() }

  connect(): void {
    if (this.abort || !this.root) return
    this.abort = new AbortController()
    this.idPrefix ??= `um-view-${++instances}`
    this.adopt(this.root)
    this.listen(this.root, this.abort.signal)
    this.render()
  }

  /** Reads what a person already did in server markup before the script arrived. */
  protected adopt(_root: HTMLElement): void {}

  disconnect(): void {
    this.abort?.abort()
    this.abort = undefined
  }

  /** Call after every change of options. */
  sync(): void { this.render() }

  /** The first content as markup, for server rendering. `connect()` takes it over in place. */
  server(): ServerView {
    this.prepare()
    // The adapter owns the accessible name. A fallback written here would look like a name from the consumer.
    const attributes = Object.entries(this.rootAttributes())
      .filter((entry): entry is [string, string] => entry[1] !== undefined && entry[0] !== 'aria-label')
    return { html: viewToHtml(this.content()), attributes: Object.fromEntries(attributes) }
  }

  protected render(): void {
    const { root } = this
    if (!this.abort || !root) return
    this.prepare()
    if (this.expected?.accepted()) {
      this.announcement = this.expected.message
      this.expected = undefined
    }
    for (const [name, value] of Object.entries(this.rootAttributes())) {
      if (value === undefined) root.removeAttribute(name)
      else if (root.getAttribute(name) !== value) root.setAttribute(name, value)
    }
    const focused = this.focused()
    patchView(root, this.content())
    if (focused && !focused.isConnected) this.fallbackFocus(focused)?.focus()
  }

  protected focused(): HTMLElement | undefined {
    const active = (this.root?.getRootNode() as Document | ShadowRoot | undefined)?.activeElement
    return active && active !== this.root && this.root!.contains(active) ? active as HTMLElement : undefined
  }

  /** Text of the live region. It is spoken when it changes. */
  protected get status(): string { return this.announcement }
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
    if (name === undefined) return {}
    if (this.root?.getAttribute('aria-label') !== name) this.ownName = name
    return { 'aria-label': name }
  }

  protected find<Element extends HTMLElement>(attribute: string, value?: string): Element | null {
    const matches = this.root?.querySelectorAll<Element>(`[${attribute}]`) ?? []
    for (const element of matches) if (value === undefined || element.getAttribute(attribute) === value) return element
    return null
  }
}

/** The closest element with the attribute around the target of an event. */
export function eventElement(event: Event, attribute: string): HTMLElement | null {
  return event.target instanceof Element ? event.target.closest<HTMLElement>(`[${attribute}]`) : null
}
