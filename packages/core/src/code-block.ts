import { CopyController } from './copy-button.js'
import { highlightCode, normalizeCodeLanguage, parseLineRange } from './highlight.js'

export interface CodeBlockLabels {
  region: string
  copy: string
  copied: string
  copyFailed: string
  markedLine: string
  wrapLines: string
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
}

const defaultLabels: CodeBlockLabels = {
  region: 'Code block',
  copy: 'Copy code',
  copied: 'Copied',
  copyFailed: 'Copy failed',
  markedLine: 'Marked line',
  wrapLines: 'Wrap lines',
}

export function codeBlockLabels(labels?: Partial<CodeBlockLabels>): CodeBlockLabels {
  return { ...defaultLabels, ...labels }
}

export class CodeBlockController {
  private connected = false
  private copyController: CopyController | undefined
  private copyState: 'idle' | 'pending' | 'copied' | 'error' = 'idle'
  private lastKey = ''

  private headerEl: HTMLElement | undefined
  private titleEl: HTMLElement | undefined
  private langEl: HTMLElement | undefined
  private copyBtn: HTMLButtonElement | undefined
  private viewportEl: HTMLElement | undefined
  private codeEl: HTMLElement | undefined
  private statusEl: HTMLElement | undefined

  constructor(
    private readonly rootEl: HTMLElement,
    private readonly readOptions: () => CodeBlockOptions,
  ) {}

  connect(): void {
    if (this.connected) return
    this.connected = true
    this.lastKey = ''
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

    const header = document.createElement('div')
    header.className = 'code-block-header'

    const meta = document.createElement('div')
    meta.className = 'code-block-meta'
    const title = document.createElement('span')
    title.className = 'code-block-title'
    const lang = document.createElement('span')
    lang.className = 'code-block-language'
    meta.append(title, lang)

    const copyBtn = document.createElement('button')
    copyBtn.type = 'button'
    copyBtn.className = 'code-block-copy'
    copyBtn.addEventListener('click', () => this.copyController?.copy())

    header.append(meta, copyBtn)

    const viewport = document.createElement('div')
    viewport.className = 'code-block-viewport'
    viewport.tabIndex = 0
    viewport.setAttribute('role', 'region')

    const pre = document.createElement('pre')
    pre.className = 'code-block-pre'
    const code = document.createElement('code')
    code.className = 'code-block-code'
    pre.append(code)
    viewport.append(pre)

    const status = document.createElement('div')
    status.className = 'code-block-status'
    status.setAttribute('role', 'status')
    status.setAttribute('aria-live', 'polite')

    this.rootEl.append(header, viewport, status)

    this.headerEl = header
    this.titleEl = title
    this.langEl = lang
    this.copyBtn = copyBtn
    this.viewportEl = viewport
    this.codeEl = code
    this.statusEl = status

    this.copyController = new CopyController({
      text: () => this.readOptions().code ?? '',
      disabled: () => !(this.readOptions().code ?? ''),
      onStateChange: state => {
        this.copyState = state
        this.updateCopyButton()
      },
      onCopy: text => {
        const labels = codeBlockLabels(this.readOptions().labels)
        this.announce(labels.copied)
        this.readOptions().onCopy?.(text)
      },
      onCopyError: () => {
        const labels = codeBlockLabels(this.readOptions().labels)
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
    const labels = codeBlockLabels(this.readOptions().labels)
    this.copyBtn.textContent = this.copyState === 'copied' ? labels.copied : this.copyState === 'error' ? labels.copyFailed : labels.copy
    if (this.copyState === 'copied') this.copyBtn.dataset.copied = 'true'
    else delete this.copyBtn.dataset.copied
  }

  sync(): void {
    if (!this.connected || !this.codeEl || !this.viewportEl) return
    const opts = this.readOptions()
    const labels = codeBlockLabels(opts.labels)
    const code = opts.code ?? ''
    const normalizedLang = normalizeCodeLanguage(opts.language)
    const startLine = Number.isInteger(opts.startLine) && (opts.startLine ?? 1) >= 1 ? opts.startLine! : 1
    const showLineNumbers = opts.showLineNumbers !== false
    const wrapLines = Boolean(opts.wrapLines)
    const hideCopy = Boolean(opts.hideCopyButton)
    const marked = parseLineRange(opts.markedLines)

    this.copyController?.sync()

    const regionLabel = opts.label || opts.title || labels.region
    this.viewportEl.setAttribute('aria-label', regionLabel)
    this.viewportEl.dataset.wrap = wrapLines ? 'true' : 'false'
    this.rootEl.dataset.language = normalizedLang

    if (this.titleEl) {
      this.titleEl.textContent = opts.title ?? ''
      this.titleEl.hidden = !opts.title
    }
    if (this.langEl) {
      const displayLang = opts.language?.trim() || ''
      this.langEl.textContent = displayLang
      this.langEl.hidden = !displayLang || normalizedLang === 'plain'
    }
    if (this.copyBtn) {
      this.copyBtn.hidden = hideCopy
      this.updateCopyButton()
    }
    if (this.headerEl) {
      const showHeader = Boolean(opts.title) || (!hideCopy) || (Boolean(opts.language?.trim()) && normalizedLang !== 'plain')
      this.headerEl.hidden = !showHeader
    }

    const markedKey = [...marked].sort((a, b) => a - b).join(',')
    const renderKey = `${code}\0${normalizedLang}\0${startLine}\0${showLineNumbers}\0${markedKey}\0${labels.markedLine}`
    if (renderKey === this.lastKey) return
    this.lastKey = renderKey

    const lines = highlightCode(code, opts.language)
    const frag = document.createDocumentFragment()

    for (let i = 0; i < lines.length; i++) {
      const lineNumber = startLine + i
      const isMarked = marked.has(lineNumber)
      const row = document.createElement('span')
      row.className = 'code-block-line'
      row.dataset.line = String(lineNumber)
      if (isMarked) row.dataset.marked = 'true'

      if (showLineNumbers) {
        const num = document.createElement('span')
        num.className = 'code-block-line-number'
        num.setAttribute('aria-hidden', 'true')
        num.textContent = String(lineNumber)
        row.append(num)
      }

      const content = document.createElement('span')
      content.className = 'code-block-line-content'

      if (isMarked) {
        const sr = document.createElement('span')
        sr.className = 'code-block-sr-only'
        sr.textContent = `${labels.markedLine}: `
        content.append(sr)
      }

      const tokens = lines[i]!
      if (tokens.length === 0) {
        content.append(document.createTextNode(''))
      } else {
        for (const token of tokens) {
          if (token.type === 'plain') {
            content.append(document.createTextNode(token.text))
          } else {
            const span = document.createElement('span')
            span.className = `code-token code-token-${token.type}`
            span.textContent = token.text
            content.append(span)
          }
        }
      }

      row.append(content)
      if (i < lines.length - 1) row.append(document.createTextNode('\n'))
      frag.append(row)
    }

    this.codeEl.replaceChildren(frag)
  }
}
