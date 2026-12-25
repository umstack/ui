import { CopyController } from './copy-button.js'
import { highlightCode, normalizeCodeLanguage } from './highlight.js'
import { parseMarkdown } from './markdown.js'
import type { MarkdownBlock, MarkdownInline } from './markdown.js'

export interface MarkdownViewerLabels {
  region: string
  copyCode: string
  copied: string
  copyFailed: string
  newTab: string
  tableRegion: string
  tooLong: (limit: number) => string
  taskCompleted: string
  taskIncomplete: string
}

export interface MarkdownViewerOptions {
  /** Untrusted Markdown text to parse and render safely. */
  content: string
  /** Optional accessible name for the viewer region. */
  label?: string
  /** Shifts heading levels down by 0..5 so embedded content fits the page outline. Defaults to 0. */
  headingOffset?: number
  /** Opens external http/https links in a new tab with rel="noopener noreferrer". Defaults to false. */
  openLinksInNewTab?: boolean
  /** Allow safe http/https/relative images. Defaults to true. */
  allowImages?: boolean
  /** Allow mailto: links. Defaults to true. */
  allowMailto?: boolean
  /** Allow tel: links. Defaults to true. */
  allowTel?: boolean
  /** Maximum characters to parse. Defaults to 500,000. */
  maxLength?: number
  labels?: Partial<MarkdownViewerLabels>
}

const defaultLabels: MarkdownViewerLabels = {
  region: 'Markdown document',
  copyCode: 'Copy code',
  copied: 'Copied',
  copyFailed: 'Copy failed',
  newTab: 'opens in a new tab',
  tableRegion: 'Table',
  tooLong: limit => `This document exceeds the ${limit.toLocaleString('en-US')} character limit.`,
  taskCompleted: 'Completed',
  taskIncomplete: 'Not completed',
}

export function markdownViewerLabels(labels?: Partial<MarkdownViewerLabels>): MarkdownViewerLabels {
  return { ...defaultLabels, ...labels }
}

export class MarkdownViewerController {
  private connected = false
  private copyControllers: CopyController[] = []
  private lastKey = ''
  private bodyEl: HTMLElement | undefined
  private statusEl: HTMLElement | undefined

  constructor(
    private readonly rootEl: HTMLElement,
    private readonly readOptions: () => MarkdownViewerOptions,
  ) {}

  connect(): void {
    if (this.connected) return
    this.connected = true
    this.rootEl.replaceChildren()
    const body = document.createElement('div')
    body.className = 'markdown-viewer-body'
    const status = document.createElement('div')
    status.className = 'markdown-viewer-status'
    status.setAttribute('role', 'status')
    status.setAttribute('aria-live', 'polite')
    this.rootEl.append(body, status)
    this.bodyEl = body
    this.statusEl = status
    this.lastKey = ''
    this.sync()
  }

  disconnect(): void {
    if (!this.connected) return
    this.connected = false
    this.disposeCopies()
  }

  private disposeCopies(): void {
    for (const c of this.copyControllers) c.dispose()
    this.copyControllers = []
  }

  private announce(message: string): void {
    if (!this.statusEl) return
    this.statusEl.textContent = ''
    this.statusEl.textContent = message
  }

  sync(): void {
    if (!this.connected || !this.bodyEl) return
    const opts = this.readOptions()
    const labels = markdownViewerLabels(opts.labels)
    const content = opts.content ?? ''
    const headingOffset = Math.max(0, Math.min(5, Math.trunc(opts.headingOffset ?? 0)))
    const openLinksInNewTab = Boolean(opts.openLinksInNewTab)
    const allowImages = opts.allowImages !== false
    const allowMailto = opts.allowMailto !== false
    const allowTel = opts.allowTel !== false
    const maxLength = opts.maxLength ?? 500_000

    const renderKey = `${content}\0${headingOffset}\0${openLinksInNewTab}\0${allowImages}\0${allowMailto}\0${allowTel}\0${maxLength}\0${labels.copyCode}\0${labels.newTab}`
    if (renderKey === this.lastKey) return
    this.lastKey = renderKey

    this.disposeCopies()

    const doc = parseMarkdown(content, { allowImages, allowMailto, allowTel, maxLength })
    if (doc.truncated) {
      const msg = document.createElement('p')
      msg.className = 'markdown-viewer-message'
      msg.setAttribute('role', 'alert')
      msg.textContent = labels.tooLong(doc.maxLength)
      this.bodyEl.replaceChildren(msg)
      return
    }

    const frag = document.createDocumentFragment()
    for (const block of doc.blocks) {
      frag.append(this.renderBlock(block, headingOffset, openLinksInNewTab, labels))
    }
    this.bodyEl.replaceChildren(frag)
  }

  private renderInlines(nodes: readonly MarkdownInline[], openLinksInNewTab: boolean, labels: MarkdownViewerLabels): DocumentFragment {
    const frag = document.createDocumentFragment()
    for (const node of nodes) {
      switch (node.type) {
        case 'text':
          frag.append(document.createTextNode(node.value))
          break
        case 'code': {
          const code = document.createElement('code')
          code.className = 'markdown-viewer-inline-code'
          code.textContent = node.value
          frag.append(code)
          break
        }
        case 'strong': {
          const el = document.createElement('strong')
          el.append(this.renderInlines(node.children, openLinksInNewTab, labels))
          frag.append(el)
          break
        }
        case 'em': {
          const el = document.createElement('em')
          el.append(this.renderInlines(node.children, openLinksInNewTab, labels))
          frag.append(el)
          break
        }
        case 'del': {
          const el = document.createElement('del')
          el.append(this.renderInlines(node.children, openLinksInNewTab, labels))
          frag.append(el)
          break
        }
        case 'break':
          frag.append(document.createElement('br'))
          break
        case 'link': {
          const a = document.createElement('a')
          a.className = 'markdown-viewer-link'
          a.setAttribute('href', node.href)
          if (node.title) a.setAttribute('title', node.title)
          if (node.external) {
            a.setAttribute('rel', 'noopener noreferrer')
            if (openLinksInNewTab) a.setAttribute('target', '_blank')
          }
          a.append(this.renderInlines(node.children, openLinksInNewTab, labels))
          if (node.external && openLinksInNewTab) {
            const sr = document.createElement('span')
            sr.className = 'markdown-viewer-sr-only'
            sr.textContent = ` (${labels.newTab})`
            a.append(sr)
          }
          frag.append(a)
          break
        }
        case 'image': {
          const img = document.createElement('img')
          img.className = 'markdown-viewer-image'
          img.setAttribute('src', node.src)
          img.setAttribute('alt', node.alt)
          img.setAttribute('loading', 'lazy')
          if (node.title) img.setAttribute('title', node.title)
          frag.append(img)
          break
        }
      }
    }
    return frag
  }

  private renderBlock(
    block: MarkdownBlock,
    headingOffset: number,
    openLinksInNewTab: boolean,
    labels: MarkdownViewerLabels,
  ): HTMLElement {
    switch (block.type) {
      case 'heading': {
        const level = Math.min(6, block.level + headingOffset) as 1 | 2 | 3 | 4 | 5 | 6
        const h = document.createElement(`h${level}`)
        h.className = `markdown-viewer-h${level}`
        h.dataset.headingId = block.id
        h.append(this.renderInlines(block.children, openLinksInNewTab, labels))
        return h
      }
      case 'paragraph': {
        const p = document.createElement('p')
        p.append(this.renderInlines(block.children, openLinksInNewTab, labels))
        return p
      }
      case 'hr': {
        const hr = document.createElement('hr')
        hr.className = 'markdown-viewer-hr'
        return hr
      }
      case 'blockquote': {
        const bq = document.createElement('blockquote')
        bq.className = 'markdown-viewer-blockquote'
        for (const child of block.children) {
          bq.append(this.renderBlock(child, headingOffset, openLinksInNewTab, labels))
        }
        return bq
      }
      case 'list': {
        const list = block.ordered ? document.createElement('ol') : document.createElement('ul')
        list.className = 'markdown-viewer-list'
        if (block.ordered && block.start !== 1) (list as HTMLOListElement).start = block.start
        for (const item of block.items) {
          const li = document.createElement('li')
          if (item.checked !== undefined) {
            li.className = 'markdown-viewer-task-item'
            const box = document.createElement('input')
            box.type = 'checkbox'
            box.className = 'markdown-viewer-task-checkbox'
            box.checked = item.checked
            box.disabled = true
            box.setAttribute('aria-label', item.checked ? labels.taskCompleted : labels.taskIncomplete)
            li.append(box)
          }
          if (item.blocks.length === 1 && item.blocks[0]!.type === 'paragraph') {
            li.append(this.renderInlines(item.blocks[0]!.children, openLinksInNewTab, labels))
          } else {
            for (const b of item.blocks) {
              li.append(this.renderBlock(b, headingOffset, openLinksInNewTab, labels))
            }
          }
          list.append(li)
        }
        return list
      }
      case 'table': {
        const wrap = document.createElement('div')
        wrap.className = 'markdown-viewer-table-wrap'
        wrap.tabIndex = 0
        wrap.setAttribute('role', 'region')
        wrap.setAttribute('aria-label', labels.tableRegion)

        const table = document.createElement('table')
        table.className = 'markdown-viewer-table'
        const thead = document.createElement('thead')
        const htr = document.createElement('tr')
        for (let col = 0; col < block.header.length; col++) {
          const th = document.createElement('th')
          th.scope = 'col'
          const align = block.align[col]
          if (align) th.dataset.align = align
          th.append(this.renderInlines(block.header[col]!, openLinksInNewTab, labels))
          htr.append(th)
        }
        thead.append(htr)

        const tbody = document.createElement('tbody')
        for (const row of block.rows) {
          const tr = document.createElement('tr')
          for (let col = 0; col < row.length; col++) {
            const td = document.createElement('td')
            const align = block.align[col]
            if (align) td.dataset.align = align
            td.append(this.renderInlines(row[col]!, openLinksInNewTab, labels))
            tr.append(td)
          }
          tbody.append(tr)
        }

        table.append(thead, tbody)
        wrap.append(table)
        return wrap
      }
      case 'code': {
        const figure = document.createElement('div')
        figure.className = 'markdown-viewer-code'
        const normalized = normalizeCodeLanguage(block.language)

        const bar = document.createElement('div')
        bar.className = 'markdown-viewer-code-bar'
        const lang = document.createElement('span')
        lang.className = 'markdown-viewer-code-lang'
        lang.textContent = block.language || 'text'
        const copyBtn = document.createElement('button')
        copyBtn.type = 'button'
        copyBtn.className = 'markdown-viewer-code-copy'
        copyBtn.textContent = labels.copyCode

        const copyCtrl = new CopyController({
          text: () => block.code,
          disabled: () => !block.code,
          onStateChange: state => {
            copyBtn.textContent = state === 'copied' ? labels.copied : state === 'error' ? labels.copyFailed : labels.copyCode
            if (state === 'copied') copyBtn.dataset.copied = 'true'
            else delete copyBtn.dataset.copied
          },
          onCopy: () => this.announce(labels.copied),
          onCopyError: () => this.announce(labels.copyFailed),
        })
        this.copyControllers.push(copyCtrl)
        copyBtn.addEventListener('click', () => copyCtrl.copy())

        bar.append(lang, copyBtn)

        const pre = document.createElement('pre')
        pre.className = 'markdown-viewer-pre'
        const code = document.createElement('code')
        if (normalized !== 'plain') code.dataset.language = normalized

        const lines = highlightCode(block.code, block.language)
        for (let i = 0; i < lines.length; i++) {
          for (const token of lines[i]!) {
            if (token.type === 'plain') {
              code.append(document.createTextNode(token.text))
            } else {
              const span = document.createElement('span')
              span.className = `markdown-token markdown-token-${token.type}`
              span.textContent = token.text
              code.append(span)
            }
          }
          if (i < lines.length - 1) code.append(document.createTextNode('\n'))
        }

        pre.append(code)
        figure.append(bar, pre)
        return figure
      }
    }
  }
}
