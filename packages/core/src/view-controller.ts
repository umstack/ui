import { renderView } from './view.js'
import type { View } from './view.js'

/**
 * Shared life of the components whose content core owns: an adapter renders one element, and the controller keeps its
 * content equal to `view()`. State survives disconnect() and connect().
 */
export abstract class ViewController<Options> {
  private connection: AbortController | undefined

  /** Without `root`, as on a server, only `view()` is used. */
  constructor(protected readonly root: HTMLElement | undefined, protected readonly readOptions: () => Options) {}

  /** The view for the current options and state. */
  abstract view(): View
  /** Adds listeners. They end with the signal. */
  protected abstract listen(root: HTMLElement, signal: AbortSignal): void
  /** Reads what a person already did in the page of a server before the script arrived. */
  protected adopt(_root: HTMLElement): void {}
  /** Runs after each update of the DOM. */
  protected updated(): void {}
  /** Where focus goes when the focused control left the page. */
  protected fallbackFocus(_lost: HTMLElement): HTMLElement | null | undefined { return undefined }

  protected get connected(): boolean { return this.connection !== undefined }

  connect(): void {
    if (this.connection || !this.root) return
    this.connection = new AbortController()
    this.adopt(this.root)
    this.listen(this.root, this.connection.signal)
    this.sync()
  }

  disconnect(): void {
    this.connection?.abort()
    this.connection = undefined
  }

  /** Call after every change of options. */
  sync(): void { this.render() }

  protected render(): void {
    const { root } = this
    if (!root || !this.connection) return
    const focused = (root.getRootNode() as Document | ShadowRoot).activeElement as HTMLElement | null
    const isInside = focused !== root && root.contains(focused)
    renderView(root, this.view())
    this.updated()
    if (isInside && !focused!.isConnected) this.fallbackFocus(focused!)?.focus()
  }

  protected find<Element extends HTMLElement>(className: string): Element | null {
    return this.root?.querySelector<Element>(`.${className}`) ?? null
  }
}

/** The first content of a component, for the page of a server. */
export function firstView<Options>(
  Controller: new (root: undefined, readOptions: () => Options) => { view: () => View },
  options: Options,
): View {
  return new Controller(undefined, () => options).view()
}
