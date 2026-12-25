export type AnnouncementPoliteness = 'polite' | 'assertive'

const hiddenRule = '[data-um-announcer]{position:absolute;inline-size:1px;block-size:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}'
const adoptedDocuments = new WeakSet<Document>()

function ensureAnnouncerSheet(doc: Document): void {
  if (adoptedDocuments.has(doc)) return
  if (typeof CSSStyleSheet !== 'function' || !('adoptedStyleSheets' in doc)) return
  try {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(hiddenRule)
    doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet]
    adoptedDocuments.add(doc)
  } catch {
    // Fall back to the .um-sr-only / [data-um-announcer] rule in @umstack/core/css/a11y.
  }
}

/** Speak status changes that have no visible text of their own. Call `dispose` on unmount. */
export class Announcer {
  private _regions = new Map<string, HTMLElement>()
  private _timers = new Map<AnnouncementPoliteness, ReturnType<typeof setTimeout>>()
  private _disposed = false

  announce(message: string, politeness: AnnouncementPoliteness = 'polite'): void {
    if (this._disposed || typeof document === 'undefined') return
    clearTimeout(this._timers.get(politeness))
    const region = this._region(politeness)
    // Screen readers announce changes to a region they already know, including repeated messages.
    region.textContent = ''
    this._timers.set(politeness, setTimeout(() => {
      this._timers.delete(politeness)
      region.textContent = message
    }, 100))
  }

  dispose(): void {
    this._disposed = true
    for (const timer of this._timers.values()) clearTimeout(timer)
    for (const region of this._regions.values()) region.remove()
    this._timers.clear()
    this._regions.clear()
  }

  private _region(politeness: AnnouncementPoliteness): HTMLElement {
    let region = this._regions.get(politeness)
    if (!region) {
      ensureAnnouncerSheet(document)
      region = document.createElement('div')
      region.className = 'um-sr-only'
      region.setAttribute('role', politeness === 'assertive' ? 'alert' : 'status')
      region.setAttribute('aria-live', politeness)
      region.setAttribute('aria-atomic', 'true')
      region.dataset.umAnnouncer = politeness
      this._regions.set(politeness, region)
    }
    // Everything outside an open modal dialog is inert, so its regions are silent.
    const root = document.activeElement?.closest('dialog[open]') ?? document.body
    if (region.parentElement !== root) root.append(region)
    return region
  }
}
