import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { parseFormula } from './formula.js'
import type { FormulaParseResult, MathNode, MathVariant } from './formula.js'
import { h, lastResult } from './view.js'
import type { View, ViewElement, ViewNode } from './view.js'
import { copyButtonView, statusView, ViewController } from './view-controller.js'
import type { ViewState } from './view-controller.js'

export type FormulaDisplay = 'block' | 'inline'

export interface FormulaViewerLabels {
  copy: string
  copied: string
  copyFailed: string
  showSource: string
  hideSource: string
  /** Shown before the source text of a formula with a mistake. */
  invalidFormula: string
  /** Shown before the source text of a formula with a command that is not supported. */
  unsupportedCommand: (command: string) => string
  empty: string
}

export interface FormulaViewerOptions {
  /** Untrusted formula in a part of LaTeX math, shown as native MathML. Anything else shows the source text. */
  formula: string
  /** Block equation or inline math. Defaults to `'block'`. */
  display?: FormulaDisplay
  /** Accessible name of the formula. The default is an English description, so set it in other languages. */
  label?: string
  /** Show a copy TeX button (block mode). Defaults to false. */
  showCopyButton?: boolean
  /** Allow toggling the raw TeX source view (block mode). Defaults to false. */
  showSourceToggle?: boolean
  /** Maximum characters accepted. Defaults to 10,000. */
  maxLength?: number
  onCopy?: (formula: string) => void
  labels?: Partial<FormulaViewerLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
}

export const formulaViewerLabels = /* @__PURE__ */ labelTable<FormulaViewerLabels>(({ t }) => ({
  copy: t('formulaViewer.copy', 'Copy TeX'),
  copied: t('formulaViewer.copied', 'Copied'),
  copyFailed: t('formulaViewer.copyFailed', 'Copy failed'),
  showSource: t('formulaViewer.showSource', 'Show TeX'),
  hideSource: t('formulaViewer.hideSource', 'Hide TeX'),
  invalidFormula: t('formulaViewer.invalidFormula', 'Invalid formula'),
  unsupportedCommand: command => t('formulaViewer.unsupportedCommand', 'Invalid formula: {command} is not supported', { command }),
  empty: t('formulaViewer.empty', 'Empty formula'),
}))

/** Letters that Unicode had before it got the whole alphabet. */
const EARLIER_LETTERS: Partial<Record<MathVariant, Readonly<Record<string, string>>>> = {
  'double-struck': { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' },
  script: { B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ', e: 'ℯ', g: 'ℊ', o: 'ℴ' },
}
const ALPHABET_START: Partial<Record<MathVariant, number>> = { 'double-struck': 0x1d538, script: 0x1d49c }

/** Browsers ignore every `mathvariant` except `normal`, so other alphabets need their own characters. */
function alphabetText(text: string, variant: MathVariant): string {
  const start = ALPHABET_START[variant]
  if (start === undefined) return text
  return text.replace(/[A-Za-z]/g, letter => {
    const earlier = EARLIER_LETTERS[variant]!
    if (Object.hasOwn(earlier, letter)) return earlier[letter]!
    const code = letter.charCodeAt(0)
    return String.fromCodePoint(start + (code < 97 ? code - 65 : code - 71))
  })
}

function mathView(node: MathNode): ViewElement {
  switch (node.kind) {
    case 'mrow': return h('mrow', {}, node.children.map(mathView))
    case 'mi': {
      if (!node.variant) return h('mi', {}, node.text)
      return h(
        'mi', { mathvariant: 'normal', 'data-variant': node.variant === 'normal' ? undefined : node.variant },
        alphabetText(node.text, node.variant),
      )
    }
    case 'mn':
    case 'mtext': return h(node.kind, {}, node.text)
    case 'mo': return h('mo', { stretchy: node.stretchy ? 'true' : undefined, fence: node.fence ? 'true' : undefined }, node.text)
    case 'mspace': return h('mspace', { width: node.width })
    case 'mfrac': return h('mfrac', { linethickness: node.linethickness }, mathView(node.numerator), mathView(node.denominator))
    case 'msqrt': return h('msqrt', {}, mathView(node.content))
    case 'mroot': return h('mroot', {}, mathView(node.base), mathView(node.index))
    case 'msup': return h('msup', {}, mathView(node.base), mathView(node.sup))
    case 'msub': return h('msub', {}, mathView(node.base), mathView(node.sub))
    case 'msubsup': return h('msubsup', {}, mathView(node.base), mathView(node.sub), mathView(node.sup))
    case 'mover': return h('mover', {}, mathView(node.base), mathView(node.over))
    case 'munder': return h('munder', {}, mathView(node.base), mathView(node.under))
    case 'munderover': return h('munderover', {}, mathView(node.base), mathView(node.under), mathView(node.over))
    case 'mtable':
      return h('mtable', {}, node.rows.map(row => h('mtr', {}, row.map(cell => h('mtd', {}, mathView(cell))))))
  }
}

interface FormulaState extends ViewState {
  showSource?: boolean
}

function createFormulaView(): (options: FormulaViewerOptions, state?: FormulaState) => View {
  const parse = lastResult((formula: string, maxLength: number | undefined) => parseFormula(formula, { maxLength }))
  const mathOf = lastResult((result: FormulaParseResult & { ok: true }) => mathView(result.root))
  return (options, state = {}) => {
    const labels = formulaViewerLabels(options.labels, options.i18n)
    const formula = options.formula ?? ''
    const display: FormulaDisplay = options.display === 'inline' ? 'inline' : 'block'
    const parsed = parse(formula, options.maxLength)
    const isEmpty = !formula.trim()

    const stage: ViewNode[] = isEmpty
      ? [h('span', { class: 'formula-viewer-empty' }, labels.empty)]
      : parsed.ok
        ? [h('math', { display, 'aria-label': options.label || parsed.spoken || undefined }, mathOf(parsed))]
        : [
            h('span', { class: 'formula-viewer-error', role: 'alert' }, parsed.command ? labels.unsupportedCommand(parsed.command) : labels.invalidFormula),
            h('code', { class: 'formula-viewer-fallback' }, formula),
          ]
    const copyable = display === 'block' && Boolean(options.showCopyButton)
    const hasSource = display === 'block' && Boolean(options.showSourceToggle)
    const showSource = Boolean(state.showSource)
    return {
      attributes: { 'data-display': display, ...(!isEmpty && !parsed.ok ? { 'data-invalid': 'true' } : {}) },
      children: [
        h('span', { class: 'formula-viewer-stage', tabindex: display === 'block' && parsed.ok && !isEmpty ? 0 : undefined }, stage),
        h(
          'span', { class: 'formula-viewer-actions', hidden: !copyable && !hasSource },
          h(
            'button',
            { type: 'button', class: 'formula-viewer-btn formula-viewer-source-toggle', hidden: !hasSource, 'aria-expanded': String(showSource) },
            showSource ? labels.hideSource : labels.showSource,
          ),
          copyButtonView('formula-viewer-btn formula-viewer-copy', state.copyState, labels, { hidden: !copyable }),
        ),
        // Not `<pre>`: this component can stand in a paragraph.
        h('code', { class: 'formula-viewer-source', hidden: !hasSource || !showSource }, formula),
        statusView('formula-viewer-status', state.message),
      ],
    }
  }
}

/** The first content of a FormulaViewer, for a server or the first render. */
export function formulaViewerView(options: FormulaViewerOptions): View {
  return createFormulaView()(options)
}

export class FormulaViewerController extends ViewController<FormulaViewerOptions> {
  private readonly render = createFormulaView()
  private showSource = false

  protected view(): View {
    return this.render(this.readOptions(), { copyState: this.copyState, message: this.message, showSource: this.showSource })
  }

  protected listen(signal: AbortSignal): void {
    this.root.addEventListener('click', event => {
      const target = event.target as Element
      if (target.closest('.formula-viewer-source-toggle')) {
        this.showSource = !this.showSource
        this.sync()
      } else if (target.closest('.formula-viewer-copy')) {
        this.copy(
          this.readOptions().formula ?? '',
          () => formulaViewerLabels(this.readOptions().labels, this.readOptions().i18n),
          formula => this.readOptions().onCopy?.(formula),
        )
      }
    }, { signal })
  }
}
