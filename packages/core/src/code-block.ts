import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { highlightCode, normalizeCodeLanguage, parseLineRange } from './highlight.js'
import type { HighlightLine } from './highlight.js'
import { h, lastResult } from './view.js'
import type { View, ViewElement, ViewNode } from './view.js'
import { copyButtonView, statusView, ViewController } from './view-controller.js'
import type { ViewState } from './view-controller.js'

export interface CodeBlockLabels {
  region: string
  copy: string
  copied: string
  copyFailed: string
  markedLine: string
}

export interface CodeBlockOptions {
  /** Source code to render safely with syntax tokens. */
  code: string
  /** Language name or alias (e.g. `ts`, `js`, `json`, `html`, `css`, `py`, `bash`, `sql`, `yaml`, `md`). */
  language?: string
  /** Optional header title or filename (e.g. `src/server.ts`). */
  title?: string
  /** Accessible name for the code region. */
  label?: string
  /** Show line numbers in a non-selectable gutter. Defaults to true. */
  showLineNumbers?: boolean
  /** First line number to display. Defaults to 1. */
  startLine?: number
  /** Line numbers to mark/highlight, e.g. `[2, 5]` or `"2, 4-6"`. */
  markedLines?: readonly number[] | string
  /** Wrap long lines instead of scrolling horizontally. Defaults to false. */
  wrapLines?: boolean
  /** Hide the copy button. Defaults to false. */
  hideCopyButton?: boolean
  onCopy?: (code: string) => void
  labels?: Partial<CodeBlockLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
}

export const codeBlockLabels = /* @__PURE__ */ labelTable<CodeBlockLabels>(({ t }) => ({
  region: t('codeBlock.region', 'Code block'),
  copy: t('codeBlock.copy', 'Copy code'),
  copied: t('codeBlock.copied', 'Copied'),
  copyFailed: t('codeBlock.copyFailed', 'Copy failed'),
  markedLine: t('codeBlock.markedLine', 'Marked line'),
}))

/** Plain text and one `<span>` for each coloured part. */
export function highlightedLineView(line: HighlightLine, prefix: string): ViewNode[] {
  return line.map(token => token.type === 'plain' ? token.text : h('span', { class: `${prefix} ${prefix}-${token.type}` }, token.text))
}

function codeLines(
  code: string, language: string | undefined, startLine: number, showLineNumbers: boolean,
  markedLines: CodeBlockOptions['markedLines'], markedLine: string,
): ViewElement[] {
  // The line ending of the last line does not start another line.
  const lines = highlightCode(code.replace(/\r?\n$/, ''), language)
  const marked = parseLineRange(markedLines)
  return lines.map((line, index) => {
    const number = startLine + index
    const isMarked = marked.has(number)
    return h(
      'span',
      { class: 'code-block-line', 'data-line': number, 'data-marked': isMarked ? 'true' : undefined },
      showLineNumbers && h('span', { class: 'code-block-line-number', 'aria-hidden': 'true' }, String(number)),
      h(
        'span', { class: 'code-block-line-content' },
        isMarked && h('span', { class: 'code-block-sr-only' }, `${markedLine}: `),
        highlightedLineView(line, 'code-token'),
      ),
      index < lines.length - 1 && '\n',
    )
  })
}

function createCodeBlockView(): (options: CodeBlockOptions, state?: ViewState) => View {
  const linesOf = lastResult(codeLines)
  return (options, state = {}) => {
    const labels = codeBlockLabels(options.labels, options.i18n)
    const code = options.code ?? ''
    const language = normalizeCodeLanguage(options.language)
    const languageName = language === 'plain' ? '' : options.language!.trim()
    const startLine = Number.isInteger(options.startLine) && options.startLine! >= 1 ? options.startLine! : 1
    const lines = linesOf(code, options.language, startLine, options.showLineNumbers !== false, options.markedLines, labels.markedLine)
    return {
      attributes: { 'data-language': language },
      children: [
        h(
          'div', { class: 'code-block-header', hidden: Boolean(options.hideCopyButton) && !options.title && !languageName },
          h(
            'div', { class: 'code-block-meta' },
            h('span', { class: 'code-block-title', hidden: !options.title }, options.title),
            h('span', { class: 'code-block-language', hidden: !languageName }, languageName),
          ),
          copyButtonView('code-block-copy', state.copyState, labels, { hidden: Boolean(options.hideCopyButton) }),
        ),
        h(
          'div',
          {
            class: 'code-block-viewport', tabindex: 0, role: 'group',
            'aria-label': options.title || options.label || labels.region, 'data-wrap': options.wrapLines ? 'true' : 'false',
          },
          h('pre', { class: 'code-block-pre' }, h('code', { class: 'code-block-code' }, lines)),
        ),
        statusView('code-block-status', state.message),
      ],
    }
  }
}

/** The first content of a CodeBlock, for a server or the first render. */
export function codeBlockView(options: CodeBlockOptions): View {
  return createCodeBlockView()(options)
}

export class CodeBlockController extends ViewController<CodeBlockOptions> {
  private readonly render = createCodeBlockView()

  protected view(): View {
    return this.render(this.readOptions(), { copyState: this.copyState, message: this.message })
  }

  protected listen(signal: AbortSignal): void {
    this.root.addEventListener('click', event => {
      if (!(event.target as Element).closest('.code-block-copy')) return
      this.copy(
        this.readOptions().code ?? '',
        () => codeBlockLabels(this.readOptions().labels, this.readOptions().i18n),
        code => this.readOptions().onCopy?.(code),
      )
    }, { signal })
  }
}
