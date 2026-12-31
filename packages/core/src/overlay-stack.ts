/** An open panel that is not a dialog and that the browser does not close on its own (`popover="manual"` or none). */
export interface OverlayLayer {
  readonly element: HTMLElement
  /** Handle a request to close with Escape or a back gesture. */
  readonly close: () => void
}

interface LayerStack {
  layers: OverlayLayer[]
  events: AbortController
}

const stacks = new WeakMap<Document, LayerStack>()

/** Whether the browser itself has a popover to close first. */
export function hasOpenAutoPopover(root: Element): boolean {
  try {
    return root.querySelector('[popover]:not([popover="manual"]):popover-open') !== null
  } catch {
    // The browser does not know `:popover-open`, so it has no native popovers either.
    return false
  }
}

/** Whether this Escape is meant for an overlay, and not for text composition or a part that already used it. */
export function isEscapeRequest(event: KeyboardEvent): boolean {
  // Safari reports the key that ends a composition with `isComposing: false` and key code 229.
  return event.key === 'Escape' && !event.defaultPrevented && !event.isComposing && event.keyCode !== 229
}

const ownerDialog = (node: EventTarget | null) => node instanceof Element ? node.closest('dialog[open]') : null

/** The top panel that belongs to this dialog, or to the page when `dialog` is null. */
export function topLayerIn(doc: Document, dialog: Element | null): OverlayLayer | undefined {
  return stacks.get(doc)?.layers.filter(layer => ownerDialog(layer.element) === dialog).at(-1)
}

/**
 * Register an open panel. Escape closes the top one in the dialog, or page, that has focus. A modal dialog
 * asks the panels inside it first when the browser requests it to close. Returns the cleanup.
 */
export function pushOverlayLayer(layer: OverlayLayer): () => void {
  const doc = layer.element.ownerDocument
  let stack = stacks.get(doc)
  if (!stack) {
    stack = { layers: [], events: new AbortController() }
    stacks.set(doc, stack)
    doc.addEventListener('keydown', event => {
      if (!isEscapeRequest(event)) return
      const top = topLayerIn(doc, ownerDialog(event.target))
      if (!top || hasOpenAutoPopover(top.element)) return
      event.preventDefault()
      top.close()
    }, { signal: stack.events.signal })
  }
  const { layers, events } = stack
  layers.push(layer)
  return () => {
    const index = layers.indexOf(layer)
    if (index < 0) return
    layers.splice(index, 1)
    if (layers.length > 0) return
    events.abort()
    stacks.delete(doc)
  }
}
