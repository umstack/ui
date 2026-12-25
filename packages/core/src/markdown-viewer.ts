import type { I18nContextValue } from './i18n/context.js'
import { getNumberFormatter } from './i18n/formatters.js'
import { labelTable } from './i18n/labels.js'
import { highlightedLineView } from './code-block.js'
import { highlightCode, normalizeCodeLanguage } from './highlight.js'
import { parseMarkdown } from './markdown.js'
import type { MarkdownBlock, MarkdownInline } from './markdown.js'
import { h, lastResult } from './view.js'
import type { View, ViewElement, ViewNode } from './view.js'
import { copyButtonView, statusView, ViewController } from './view-controller.js'
import type { ViewState } from './view-controller.js'

export interface MarkdownViewerLabels {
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
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
}

export const markdownViewerLabels = /* @__PURE__ */ labelTable<MarkdownViewerLabels>(({ t, locale }) => ({
  copyCode: t('markdownViewer.copyCode', 'Copy code'),
  copied: t('markdownViewer.copied', 'Copied'),
  copyFailed: t('markdownViewer.copyFailed', 'Copy failed'),
  newTab: t('markdownViewer.newTab', 'opens in a new tab'),
  tableRegion: t('markdownViewer.tableRegion', 'Table'),
  tooLong: limit => t('markdownViewer.tooLong', 'This document exceeds the {limit} character limit.', { limit: getNumberFormatter(locale).format(limit) }),
  taskCompleted: t('markdownViewer.taskCompleted', 'Completed'),
  taskIncomplete: t('markdownViewer.taskIncomplete', 'Not completed'),
}))

type RenderOptions = Pick<MarkdownViewerOptions, 'openLinksInNewTab'> & { headingOffset: number; labels: MarkdownViewerLabels }

function inlineViews(nodes: readonly MarkdownInline[], options: RenderOptions): ViewNode[] {
  return nodes.map(node => {
    switch (node.type) {
      case 'text': return node.value
      case 'break': return h('br')
      case 'code': return h('code', { class: 'markdown-viewer-inline-code' }, node.value)
      case 'image':
        return h('img', {
          class: 'markdown-viewer-image', src: node.src, alt: node.alt, title: node.title, loading: 'lazy',
          // The document is not trusted, so its images do not learn which page shows them.
          referrerpolicy: 'no-referrer',
        })
      case 'link': {
        const newTab = node.external && Boolean(options.openLinksInNewTab)
        return h(
          'a',
          {
            class: 'markdown-viewer-link', href: node.href, title: node.title,
            rel: node.external ? 'noopener noreferrer' : undefined, target: newTab ? '_blank' : undefined,
          },
          inlineViews(node.children, options),
          newTab && h('span', { class: 'markdown-viewer-sr-only' }, ` (${options.labels.newTab})`),
        )
      }
      default: return h(node.type, {}, inlineViews(node.children, options))
    }
  })
}

function blockView(block: MarkdownBlock, options: RenderOptions): ViewElement {
  const { labels } = options
  switch (block.type) {
    case 'heading': {
      const level = Math.min(6, block.level + options.headingOffset)
      return h(`h${level}`, { class: `markdown-viewer-h${level}`, 'data-heading-id': block.id }, inlineViews(block.children, options))
    }
    case 'paragraph': return h('p', {}, inlineViews(block.children, options))
    case 'hr': return h('hr', { class: 'markdown-viewer-hr' })
    case 'blockquote':
      return h('blockquote', { class: 'markdown-viewer-blockquote' }, block.children.map(child => blockView(child, options)))
    case 'list':
      return h(
        block.ordered ? 'ol' : 'ul',
        { class: 'markdown-viewer-list', start: block.ordered && block.start !== 1 ? block.start : undefined },
        block.items.map(item => {
          const done = item.checked
          return h(
            'li', { class: done === undefined ? undefined : 'markdown-viewer-task-item' },
            done !== undefined && h('input', {
              type: 'checkbox', class: 'markdown-viewer-task-checkbox', checked: done, disabled: true,
              'aria-label': done ? labels.taskCompleted : labels.taskIncomplete,
            }),
            item.blocks.map(child => block.tight && child.type === 'paragraph' ? inlineViews(child.children, options) : blockView(child, options)),
          )
        }),
      )
    case 'table': {
      const cells = (tag: string, row: MarkdownInline[][]) => row.map((cell, column) => h(
        tag, { scope: tag === 'th' ? 'col' : undefined, 'data-align': block.align[column] ?? undefined }, inlineViews(cell, options),
      ))
      return h(
        'div', { class: 'markdown-viewer-table-wrap', tabindex: 0, role: 'group', 'aria-label': labels.tableRegion },
        h(
          'table', { class: 'markdown-viewer-table' },
          h('thead', {}, h('tr', {}, cells('th', block.header))),
          h('tbody', {}, block.rows.map(row => h('tr', {}, cells('td', row)))),
        ),
      )
    }
    case 'code': {
      const language = normalizeCodeLanguage(block.language)
      return h(
        'div', { class: 'markdown-viewer-code' },
        h(
          'div', { class: 'markdown-viewer-code-bar' },
          h('span', { class: 'markdown-viewer-code-lang' }, block.language),
          copyButtonView('markdown-viewer-code-copy', 'idle', { ...labels, copy: labels.copyCode }, { disabled: !block.code }),
        ),
        h(
          'pre', { class: 'markdown-viewer-pre', tabindex: 0 },
          h(
            'code', { 'data-language': language === 'plain' ? undefined : language },
            highlightCode(block.code, block.language).map((line, index) => [index > 0 && '\n', highlightedLineView(line, 'markdown-token')]),
          ),
        ),
      )
    }
  }
}

interface MarkdownState extends ViewState {
  /** Position of the code block whose button was used last. */
  copiedCode?: number
}

const COPY_BUTTON = 'markdown-viewer-code-copy'

function createMarkdownView(): (options: MarkdownViewerOptions, state?: MarkdownState) => View {
  const bodyOf = lastResult((content: string, options: Omit<MarkdownViewerOptions, 'content' | 'labels'>, labels: MarkdownViewerLabels) => {
    const document = parseMarkdown(content, options)
    if (document.truncated) {
      return h(
        'div', { class: 'markdown-viewer-body' },
        h('p', { class: 'markdown-viewer-message', role: 'alert' }, labels.tooLong(document.maxLength)),
      )
    }
    const headingOffset = Math.max(0, Math.min(5, Math.trunc(options.headingOffset ?? 0) || 0))
    const render: RenderOptions = { openLinksInNewTab: options.openLinksInNewTab, headingOffset, labels }
    return h('div', { class: 'markdown-viewer-body' }, document.blocks.map(block => blockView(block, render)))
  })
  return (options, state = {}) => {
    const labels = markdownViewerLabels(options.labels, options.i18n)
    const { headingOffset, openLinksInNewTab, allowImages, allowMailto, allowTel, maxLength } = options
    let body = bodyOf(options.content ?? '', { headingOffset, openLinksInNewTab, allowImages, allowMailto, allowTel, maxLength }, labels)
    if (state.copiedCode !== undefined && state.copyState !== 'idle') {
      body = withCopyState(body, { index: state.copiedCode }, copyButtonView(COPY_BUTTON, state.copyState, { ...labels, copy: labels.copyCode }))
    }
    return { attributes: {}, children: [body, statusView('markdown-viewer-status', state.message)] }
  }
}

/** The same content with another copy button in the code block at `position.index`. Everything else stays the same object. */
function withCopyState(element: ViewElement, position: { index: number }, button: ViewElement): ViewElement {
  if (element.attributes.class === COPY_BUTTON) return position.index-- === 0 ? button : element
  let changed = false
  const children = element.children.map(child => {
    if (typeof child === 'string' || position.index < 0) return child
    const next = withCopyState(child, position, button)
    if (next !== child) changed = true
    return next
  })
  return changed ? { ...element, children } : element
}

/** The first content of a MarkdownViewer, for a server or the first render. */
export function markdownViewerView(options: MarkdownViewerOptions): View {
  return createMarkdownView()(options)
}

function decodeFragment(fragment: string): string {
  try {
    return decodeURIComponent(fragment)
  } catch {
    return fragment
  }
}

export class MarkdownViewerController extends ViewController<MarkdownViewerOptions> {
  private readonly render = createMarkdownView()
  private copiedCode: number | undefined

  protected view(): View {
    return this.render(this.readOptions(), { copyState: this.copyState, message: this.message, copiedCode: this.copiedCode })
  }

  protected listen(signal: AbortSignal): void {
    this.root.addEventListener('click', event => {
      const target = event.target as Element
      const button = target.closest<HTMLElement>(`.${COPY_BUTTON}`)
      if (button) this.copyCode(button)
      const link = target.closest('a[href^="#"]')
      if (link && !event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) this.openHeading(event, link)
    }, { signal })
  }

  private copyCode(button: HTMLElement): void {
    this.copiedCode = [...this.root.querySelectorAll(`.${COPY_BUTTON}`)].indexOf(button)
    this.copy(
      button.closest('.markdown-viewer-code')?.querySelector('pre')?.textContent ?? '',
      () => markdownViewerLabels(this.readOptions().labels, this.readOptions().i18n),
    )
  }

  /** Headings have no `id`, because text that is not trusted must not choose ids of the page. Links to them work here. */
  private openHeading(event: MouseEvent, link: Element): void {
    const id = decodeFragment(link.getAttribute('href')!.slice(1))
    const heading = [...this.root.querySelectorAll<HTMLElement>('[data-heading-id]')].find(item => item.dataset.headingId === id)
    if (!heading) return
    event.preventDefault()
    heading.tabIndex = -1
    heading.focus({ preventScroll: true })
    heading.scrollIntoView({ block: 'start' })
  }
}
