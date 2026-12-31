import { callListener } from './call-listener.js'

interface OutsideEntry {
  elements: () => Iterable<Element | null | undefined>
  listener: (event: PointerEvent) => void
  startedOutside: boolean
}

interface DocumentOutsideRegistry {
  entries: Set<OutsideEntry>
  controller: AbortController
}

const registries = new WeakMap<Document, DocumentOutsideRegistry>()

function isOutside(entry: OutsideEntry, path: ReadonlySet<EventTarget>): boolean {
  for (const element of entry.elements()) if (element && path.has(element)) return false
  return true
}

function getRegistry(doc: Document): DocumentOutsideRegistry {
  let registry = registries.get(doc)
  if (registry) return registry
  const entries = new Set<OutsideEntry>()
  const controller = new AbortController()
  const options = { capture: true, signal: controller.signal }
  doc.addEventListener('pointerdown', event => {
    if (entries.size === 0) return
    const path = new Set(event.composedPath())
    for (const entry of entries) entry.startedOutside = isOutside(entry, path)
  }, options)
  doc.addEventListener('pointercancel', () => {
    for (const entry of entries) entry.startedOutside = false
  }, options)
  doc.addEventListener('pointerup', event => {
    if (entries.size === 0) return
    const path = new Set(event.composedPath())
    for (const entry of [...entries]) {
      const outside = entry.startedOutside && isOutside(entry, path)
      entry.startedOutside = false
      if (outside && entries.has(entry)) callListener(entry.listener, event)
    }
  }, options)
  registry = { entries, controller }
  registries.set(doc, registry)
  return registry
}

/**
 * Report a completed press outside every given element. A press that starts or
 * ends inside, or turns into a scroll, is ignored. Pass the trigger along with
 * its panel so the trigger's own click can still toggle the panel.
 * Elements are read on each press. Returns the cleanup function.
 */
export function observeInteractOutside(
  elements: () => Iterable<Element | null | undefined>,
  listener: (event: PointerEvent) => void,
): () => void {
  if (typeof document === 'undefined') return () => {}
  const doc = document
  const registry = getRegistry(doc)
  const entry: OutsideEntry = { elements, listener, startedOutside: false }
  registry.entries.add(entry)
  return () => {
    registry.entries.delete(entry)
    if (registry.entries.size === 0) {
      registry.controller.abort()
      if (registries.get(doc) === registry) registries.delete(doc)
    }
  }
}
