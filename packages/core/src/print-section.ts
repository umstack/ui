export interface PrintSectionOptions {
  /** Optional temporary document title used while printing. */
  documentTitle?: string
  /** Additional `@media print` CSS rules applied during the print operation. */
  pageStyle?: string
  /** Called right before `window.print()` runs. */
  onBeforePrint?: () => void
  /** Called after printing finishes and DOM attributes are restored. */
  onAfterPrint?: () => void
}

export interface PrintSectionSnapshot {
  readonly printing: boolean
  readonly supported: boolean
}

const PRINT_STYLE_ATTR = 'data-um-print-style'
const PRINT_HIDDEN_ATTR = 'data-um-print-hidden'
const PRINT_TARGET_ATTR = 'data-um-print-target'
/** Without `afterprint` support, the first use of the page after the dialog means that printing ended. */
const PRINT_END_EVENTS = ['afterprint', 'pointerdown', 'keydown']

function canPrint(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined' && typeof window.print === 'function'
}

function isPrintable(element: Element): boolean {
  const { body, head } = element.ownerDocument
  return Boolean(body && head && body.contains(element))
}

/** Adds CSS to the page and returns a function that removes it. */
function addRules(doc: Document, css: string): () => void {
  // A sheet can be used only in the document whose window made it.
  const Sheet = doc.defaultView?.CSSStyleSheet
  if (Sheet && 'adoptedStyleSheets' in doc) {
    const sheet = new Sheet()
    sheet.replaceSync(css)
    doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet]
    return () => { doc.adoptedStyleSheets = doc.adoptedStyleSheets.filter(item => item !== sheet) }
  }
  // csp: only for browsers without adoptedStyleSheets, where no other way to add a print rule exists.
  const style = doc.createElement('style')
  style.setAttribute(PRINT_STYLE_ATTR, '')
  style.textContent = css
  doc.head.append(style)
  return () => style.remove()
}

/**
 * Isolate a single DOM subtree for printing by hiding all non-ancestor siblings
 * inside `@media print`, calling `window.print()`, and restoring the DOM when printing ends.
 * Returns a cleanup function that restores the document immediately if needed.
 */
export function printElement(element: Element, options: PrintSectionOptions = {}): () => void {
  if (!canPrint()) return () => {}
  const doc = element.ownerDocument
  const win = doc.defaultView ?? window
  if (!isPrintable(element)) return () => {}

  const hiddenElements: Element[] = []
  let current: Element | null = element
  while (current && current !== doc.body) {
    const parent: Element | null = current.parentElement
    if (!parent) break
    for (const sibling of Array.from(parent.children)) {
      if (sibling === current) continue
      if (!sibling.hasAttribute(PRINT_HIDDEN_ATTR)) {
        sibling.setAttribute(PRINT_HIDDEN_ATTR, '')
        hiddenElements.push(sibling)
      }
    }
    current = parent
  }

  element.setAttribute(PRINT_TARGET_ATTR, '')

  const extraRules = options.pageStyle ? `\n${options.pageStyle}` : ''
  const removeRules = addRules(
    doc,
    `@media print { [${PRINT_HIDDEN_ATTR}] { display: none !important; }${extraRules} }`,
  )

  const previousTitle = doc.title
  const changedTitle = typeof options.documentTitle === 'string' && options.documentTitle.length > 0
  if (changedTitle) doc.title = options.documentTitle!

  let cleaned = false
  const cleanup = () => {
    if (cleaned) return
    cleaned = true
    for (const name of PRINT_END_EVENTS) win.removeEventListener(name, cleanup, true)
    for (const node of hiddenElements) node.removeAttribute(PRINT_HIDDEN_ATTR)
    element.removeAttribute(PRINT_TARGET_ATTR)
    removeRules()
    if (changedTitle) doc.title = previousTitle
    options.onAfterPrint?.()
  }

  for (const name of PRINT_END_EVENTS) win.addEventListener(name, cleanup, true)

  let started = false
  try {
    options.onBeforePrint?.()
    // Desktop browsers block here. Phones return at once and read the page later, so wait for the end.
    win.print()
    started = true
  } finally {
    if (!started) cleanup()
  }

  return cleanup
}

/**
 * Stateful controller for printing a specific section of a page while keeping
 * live form values, canvas drawings, and CSS custom properties intact.
 */
export class PrintSectionController {
  private getTarget: (() => Element | null | undefined) | undefined
  private options: PrintSectionOptions
  private activeCleanup: (() => void) | undefined
  private disposed = false
  private readonly listeners = new Set<() => void>()
  private snapshot: PrintSectionSnapshot

  constructor(options: PrintSectionOptions & { target?: () => Element | null | undefined } = {}) {
    this.getTarget = options.target
    this.options = options
    this.snapshot = { printing: false, supported: canPrint() }
  }

  private emit(printing: boolean): void {
    const supported = canPrint()
    if (this.snapshot.printing === printing && this.snapshot.supported === supported) return
    this.snapshot = { printing, supported }
    for (const listener of this.listeners) listener()
  }

  setOptions(options: PrintSectionOptions & { target?: () => Element | null | undefined }): void {
    this.getTarget = options.target
    this.options = options
  }

  getSnapshot(): PrintSectionSnapshot {
    return this.snapshot
  }

  print(explicitTarget?: Element | null, overrideOptions?: PrintSectionOptions): boolean {
    if (this.disposed || !canPrint()) return false
    const target = explicitTarget !== undefined ? explicitTarget : this.getTarget?.()
    if (!target || !isPrintable(target)) return false

    this.activeCleanup?.()
    this.emit(true)
    const merged: PrintSectionOptions = {
      ...this.options,
      ...overrideOptions,
      onBeforePrint: () => {
        this.options.onBeforePrint?.()
        overrideOptions?.onBeforePrint?.()
      },
      onAfterPrint: () => {
        this.activeCleanup = undefined
        if (!this.disposed) this.emit(false)
        this.options.onAfterPrint?.()
        overrideOptions?.onAfterPrint?.()
      },
    }
    this.activeCleanup = printElement(target, merged)
    return true
  }

  cancel(): void {
    this.activeCleanup?.()
    this.activeCleanup = undefined
    if (!this.disposed) this.emit(false)
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.activeCleanup?.()
    this.activeCleanup = undefined
    this.listeners.clear()
  }
}

export function createPrintSection(
  options?: PrintSectionOptions & { target?: () => Element | null | undefined },
): PrintSectionController {
  return new PrintSectionController(options)
}
