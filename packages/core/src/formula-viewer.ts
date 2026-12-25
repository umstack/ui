import { CopyController } from './copy-button.js'
import { parseFormula } from './formula.js'
import type { MathNode } from './formula.js'

export type FormulaDisplay = 'block' | 'inline'

export interface FormulaViewerLabels {
  region: string
  copy: string
  copied: string
  copyFailed: string
  showSource: string
  hideSource: string
  invalidFormula: string
  empty: string
}

export interface FormulaViewerOptions {
  /** Untrusted LaTeX math expression rendered to native MathML. */
  formula: string
  /** Block equation or inline math. Defaults to `'block'`. */
  display?: FormulaDisplay
  /** Optional accessible name describing the formula. */
  label?: string
  /** Show a copy TeX button (block mode). Defaults to false. */
  showCopyButton?: boolean
  /** Allow toggling the raw TeX source view (block mode). Defaults to false. */
  showSourceToggle?: boolean
  /** Maximum characters accepted. Defaults to 10,000. */
  maxLength?: number
  onCopy?: (formula: string) => void
  labels?: Partial<FormulaViewerLabels>
}

const MATHML_NS = 'http://www.w3.org/1998/Math/MathML'

const defaultLabels: FormulaViewerLabels = {
  region: 'Mathematical formula',
  copy: 'Copy TeX',
  copied: 'Copied',
  copyFailed: 'Copy failed',
  showSource: 'Show TeX',
  hideSource: 'Hide TeX',
  invalidFormula: 'Invalid formula',
  empty: 'Empty formula',
}

export function formulaViewerLabels(labels?: Partial<FormulaViewerLabels>): FormulaViewerLabels {
  return { ...defaultLabels, ...labels }
}

function renderMathNode(node: MathNode): Element {
  const el = (tag: string) => document.createElementNS(MATHML_NS, tag)

  switch (node.kind) {
    case 'mrow': {
      const mrow = el('mrow')
      for (const child of node.children) mrow.append(renderMathNode(child))
      return mrow
    }
    case 'mi': {
      const mi = el('mi')
      if (node.variant) mi.setAttribute('mathvariant', node.variant)
      mi.textContent = node.text
      return mi
    }
    case 'mn': {
      const mn = el('mn')
      mn.textContent = node.text
      return mn
    }
    case 'mo': {
      const mo = el('mo')
      if (node.stretchy) mo.setAttribute('stretchy', 'true')
      if (node.fence) mo.setAttribute('fence', 'true')
      mo.textContent = node.text
      return mo
    }
    case 'mtext': {
      const mtext = el('mtext')
      mtext.textContent = node.text
      return mtext
    }
    case 'mspace': {
      const mspace = el('mspace')
      mspace.setAttribute('width', node.width)
      return mspace
    }
    case 'mfrac': {
      const mfrac = el('mfrac')
      if (node.linethickness !== undefined) mfrac.setAttribute('linethickness', node.linethickness)
      mfrac.append(renderMathNode(node.numerator), renderMathNode(node.denominator))
      return mfrac
    }
    case 'msqrt': {
      const msqrt = el('msqrt')
      msqrt.append(renderMathNode(node.content))
      return msqrt
    }
    case 'mroot': {
      const mroot = el('mroot')
      mroot.append(renderMathNode(node.base), renderMathNode(node.index))
      return mroot
    }
    case 'msup': {
      const msup = el('msup')
      msup.append(renderMathNode(node.base), renderMathNode(node.sup))
      return msup
    }
    case 'msub': {
      const msub = el('msub')
      msub.append(renderMathNode(node.base), renderMathNode(node.sub))
      return msub
    }
    case 'msubsup': {
      const msubsup = el('msubsup')
      msubsup.append(renderMathNode(node.base), renderMathNode(node.sub), renderMathNode(node.sup))
      return msubsup
    }
    case 'mover': {
      const mover = el('mover')
      mover.append(renderMathNode(node.base), renderMathNode(node.over))
      return mover
    }
    case 'munder': {
      const munder = el('munder')
      munder.append(renderMathNode(node.base), renderMathNode(node.under))
      return munder
    }
    case 'munderover': {
      const munderover = el('munderover')
      munderover.append(renderMathNode(node.base), renderMathNode(node.under), renderMathNode(node.over))
      return munderover
    }
    case 'mtable': {
      const mtable = el('mtable')
      for (const row of node.rows) {
        const mtr = el('mtr')
        for (const cell of row) {
          const mtd = el('mtd')
          mtd.append(renderMathNode(cell))
          mtr.append(mtd)
        }
        mtable.append(mtr)
      }
      return mtable
    }
  }
}

export class FormulaViewerController {
  private connected = false
  private showSource = false
  private copyController: CopyController | undefined
  private copyState: 'idle' | 'pending' | 'copied' | 'error' = 'idle'
  private stageEl: HTMLElement | undefined
  private actionsEl: HTMLElement | undefined
  private copyBtn: HTMLButtonElement | undefined
  private sourceBtn: HTMLButtonElement | undefined
  private sourcePre: HTMLPreElement | undefined
  private statusEl: HTMLElement | undefined

  constructor(
    private readonly rootEl: HTMLElement,
    private readonly readOptions: () => FormulaViewerOptions,
  ) {}

  connect(): void {
    if (this.connected) return
    this.connected = true
    this.buildShell()
    this.sync()
  }

  disconnect(): void {
    if (!this.connected) return
    this.connected = false
    this.copyController?.dispose()
    this.copyController = undefined
  }

  private buildShell(): void {
    this.rootEl.replaceChildren()

    const stage = document.createElement('span')
    stage.className = 'formula-viewer-stage'

    const actions = document.createElement('span')
    actions.className = 'formula-viewer-actions'

    const sourceBtn = document.createElement('button')
    sourceBtn.type = 'button'
    sourceBtn.className = 'formula-viewer-btn formula-viewer-source-toggle'
    sourceBtn.addEventListener('click', () => {
      this.showSource = !this.showSource
      this.sync()
    })

    const copyBtn = document.createElement('button')
    copyBtn.type = 'button'
    copyBtn.className = 'formula-viewer-btn formula-viewer-copy'
    copyBtn.addEventListener('click', () => this.copyController?.copy())

    actions.append(sourceBtn, copyBtn)

    const sourcePre = document.createElement('pre')
    sourcePre.className = 'formula-viewer-source'
    sourcePre.hidden = true

    const status = document.createElement('span')
    status.className = 'formula-viewer-status'
    status.setAttribute('role', 'status')
    status.setAttribute('aria-live', 'polite')

    this.rootEl.append(stage, actions, sourcePre, status)

    this.stageEl = stage
    this.actionsEl = actions
    this.sourceBtn = sourceBtn
    this.copyBtn = copyBtn
    this.sourcePre = sourcePre
    this.statusEl = status

    this.copyController = new CopyController({
      text: () => this.readOptions().formula ?? '',
      disabled: () => !(this.readOptions().formula ?? '').trim(),
      onStateChange: state => {
        this.copyState = state
        this.updateCopyButton()
      },
      onCopy: text => {
        const labels = formulaViewerLabels(this.readOptions().labels)
        this.announce(labels.copied)
        this.readOptions().onCopy?.(text)
      },
      onCopyError: () => {
        const labels = formulaViewerLabels(this.readOptions().labels)
        this.announce(labels.copyFailed)
      },
    })
  }

  private announce(message: string): void {
    if (!this.statusEl) return
    this.statusEl.textContent = ''
    this.statusEl.textContent = message
  }

  private updateCopyButton(): void {
    if (!this.copyBtn) return
    const labels = formulaViewerLabels(this.readOptions().labels)
    this.copyBtn.textContent = this.copyState === 'copied' ? labels.copied : this.copyState === 'error' ? labels.copyFailed : labels.copy
    if (this.copyState === 'copied') this.copyBtn.dataset.copied = 'true'
    else delete this.copyBtn.dataset.copied
  }

  sync(): void {
    if (!this.connected || !this.stageEl) return
    const opts = this.readOptions()
    const labels = formulaViewerLabels(opts.labels)
    const formula = opts.formula ?? ''
    const display: FormulaDisplay = opts.display === 'inline' ? 'inline' : 'block'

    this.rootEl.dataset.display = display
    this.copyController?.sync()

    const parsed = parseFormula(formula, { maxLength: opts.maxLength })
    if (!parsed.ok) {
      this.rootEl.dataset.invalid = 'true'
      const err = document.createElement('span')
      err.className = 'formula-viewer-error'
      err.setAttribute('role', 'alert')
      err.textContent = `${labels.invalidFormula}: ${parsed.error}`
      const raw = document.createElement('code')
      raw.className = 'formula-viewer-fallback'
      raw.textContent = formula
      this.stageEl.replaceChildren(err, raw)
    } else {
      delete this.rootEl.dataset.invalid
      if (!formula.trim()) {
        const empty = document.createElement('span')
        empty.className = 'formula-viewer-empty'
        empty.textContent = labels.empty
        this.stageEl.replaceChildren(empty)
      } else {
        const math = document.createElementNS(MATHML_NS, 'math')
        math.setAttribute('display', display)
        math.setAttribute('aria-label', opts.label || parsed.spoken || labels.region)
        math.append(renderMathNode(parsed.root))
        this.stageEl.replaceChildren(math)
      }
    }

    const showCopy = display === 'block' && Boolean(opts.showCopyButton)
    const showSourceToggle = display === 'block' && Boolean(opts.showSourceToggle)
    if (this.copyBtn) {
      this.copyBtn.hidden = !showCopy
      this.updateCopyButton()
    }
    if (this.sourceBtn) {
      this.sourceBtn.hidden = !showSourceToggle
      this.sourceBtn.setAttribute('aria-expanded', String(this.showSource))
      this.sourceBtn.textContent = this.showSource ? labels.hideSource : labels.showSource
    }
    if (this.actionsEl) {
      this.actionsEl.hidden = !showCopy && !showSourceToggle
    }
    if (this.sourcePre) {
      this.sourcePre.hidden = !showSourceToggle || !this.showSource
      this.sourcePre.textContent = formula
    }
  }
}
