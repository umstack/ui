import { Announcer } from './announcer.js'
import { safeNavigationHref } from './bottom-nav.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { foldSearchText } from './search-text.js'

export interface HelpPanelArticle {
  id: string
  title: string
  body: string
  defaultOpen?: boolean
}

export interface HelpPanelLink {
  label: string
  href: string
  external?: boolean
}

export interface HelpPanelShortcut {
  keys: string
  label: string
}

export interface HelpPanelContext {
  id: string
  /** Exact key/path or prefix glob (e.g. "/courses/*"). Accepts one or several patterns. */
  match: string | readonly string[]
  title: string
  summary?: string
  articles?: readonly HelpPanelArticle[]
  links?: readonly HelpPanelLink[]
  shortcuts?: readonly HelpPanelShortcut[]
  /** Used when no pattern matches the current pageKey. */
  fallback?: boolean
}

export interface HelpPanelLabels {
  panel: string
  close: string
  search: string
  searchPlaceholder: string
  currentPage: string
  allTopics: string
  linksHeading: string
  shortcutsHeading: string
  empty: string
  contextChanged: (title: string) => string
}

export type HelpPanelMode = 'inline' | 'overlay'

export interface HelpPanelOptions {
  /** Contextual help definitions for different pages or routes. */
  contexts: readonly HelpPanelContext[]
  /** Current page route or key (e.g. "/courses/algorithms"). */
  pageKey: string
  /** Controlled open state. Defaults to true when uncontrolled and defaultOpen is omitted. */
  open?: boolean
  /** Initial open state when uncontrolled. Defaults to true. */
  defaultOpen?: boolean
  /** Display mode: docked inline or floating side overlay. Defaults to "inline". */
  mode?: HelpPanelMode
  /** Accessible landmark name. Defaults to labels.panel. */
  label?: string
  labels?: Partial<HelpPanelLabels>
  /** Texts of the page's locale provider. `labels` and the text props win over it. */
  i18n?: I18nContextValue
  onOpenChange?: (open: boolean) => void
}

const helpPanelLabels = /* @__PURE__ */ labelTable<HelpPanelLabels>(({ t }) => ({
  panel: t('helpPanel.panel', 'Contextual help'),
  close: t('helpPanel.close', 'Close help panel'),
  search: t('helpPanel.search', 'Search help topics'),
  searchPlaceholder: t('helpPanel.searchPlaceholder', 'Search help…'),
  currentPage: t('helpPanel.currentPage', 'This page'),
  allTopics: t('helpPanel.allTopics', 'All topics'),
  linksHeading: t('helpPanel.linksHeading', 'Guides and links'),
  shortcutsHeading: t('helpPanel.shortcutsHeading', 'Keyboard shortcuts'),
  empty: t('helpPanel.empty', 'No help topics match your search.'),
  contextChanged: title => t('helpPanel.contextChanged', 'Help updated for {title}', { title }),
}))

/** The English texts. Pass `i18n` to the component for the language of the page. */
export const defaultHelpPanelLabels: HelpPanelLabels = /* @__PURE__ */ helpPanelLabels()

export function resolveHelpPanelLabels(labels?: Partial<HelpPanelLabels>, i18n?: I18nContextValue): HelpPanelLabels {
  return helpPanelLabels(labels, i18n)
}

function normalizePath(value: string): string {
  const trimmed = value.trim()
  if (trimmed.length > 1 && trimmed.endsWith('/')) return trimmed.slice(0, -1)
  return trimmed
}

function patternScore(pattern: string, pageKey: string): number {
  const normPattern = normalizePath(pattern)
  const normPage = normalizePath(pageKey)
  if (normPattern === '*' || normPattern === '/*') return 1
  if (normPattern === normPage) return 10_000 + normPattern.length
  if (normPattern.endsWith('/*')) {
    const prefix = normPattern.slice(0, -2)
    if (normPage === prefix || normPage.startsWith(`${prefix}/`)) {
      return 100 + prefix.length
    }
  } else if (normPattern.endsWith('*')) {
    const prefix = normPattern.slice(0, -1)
    if (normPage.startsWith(prefix)) return 50 + prefix.length
  }
  return 0
}

/**
 * Picks the highest-specificity help context matching `pageKey`:
 * exact match > longest prefix/glob match > `fallback: true` > first entry.
 */
export function resolveHelpContext(
  contexts: readonly HelpPanelContext[],
  pageKey: string,
): HelpPanelContext | undefined {
  if (contexts.length === 0) return undefined
  let best: HelpPanelContext | undefined
  let bestScore = 0

  for (const ctx of contexts) {
    const patterns = Array.isArray(ctx.match) ? ctx.match : [ctx.match]
    for (const pattern of patterns) {
      const score = patternScore(pattern, pageKey)
      if (score > bestScore) {
        bestScore = score
        best = ctx
      }
    }
  }

  if (best) return best
  return contexts.find(ctx => ctx.fallback) ?? contexts[0]
}

export interface HelpPanelView {
  context: HelpPanelContext | undefined
  articles: Array<HelpPanelArticle & { contextTitle?: string }>
  links: Array<{ label: string; href: string; external: boolean }>
  shortcuts: readonly HelpPanelShortcut[]
  isSearching: boolean
  labels: HelpPanelLabels
}

export function buildHelpPanelView(
  options: HelpPanelOptions,
  query: string,
  scope: 'current' | 'all',
): HelpPanelView {
  const labels = resolveHelpPanelLabels(options.labels, options.i18n)
  const context = resolveHelpContext(options.contexts, options.pageKey)
  const folded = foldSearchText(query.trim())
  const isSearching = folded.length > 0

  const sourceContexts = scope === 'all' || isSearching
    ? options.contexts
    : (context ? [context] : [])

  const articles: Array<HelpPanelArticle & { contextTitle?: string }> = []
  for (const ctx of sourceContexts) {
    for (const article of ctx.articles ?? []) {
      if (folded) {
        const hay = foldSearchText(`${ctx.title} ${article.title} ${article.body}`)
        if (!hay.includes(folded)) continue
      }
      articles.push({
        ...article,
        contextTitle: sourceContexts.length > 1 ? ctx.title : undefined,
      })
    }
  }

  const links: Array<{ label: string; href: string; external: boolean }> = []
  for (const link of context?.links ?? []) {
    const href = safeNavigationHref(link.href)
    if (!href) continue
    links.push({ label: link.label, href, external: Boolean(link.external) })
  }

  return {
    context,
    articles,
    links,
    shortcuts: context?.shortcuts ?? [],
    isSearching,
    labels,
  }
}

/**
 * Closes HelpPanel on Escape and announces a changed page. Focus never moves by itself: it goes back
 * where it was when the panel closes around it, and to the title when the page change removes its link.
 */
export class HelpPanelController {
  private readonly root: HTMLElement
  private readonly getOpen: () => boolean
  private readonly requestClose: () => void
  private readonly announcer = new Announcer()
  private abort: AbortController | undefined
  private changes: MutationObserver | undefined
  private lastContextId: string | undefined
  /** What had focus before the panel opened, or before the user entered it. */
  private opener: HTMLElement | undefined
  private focused: HTMLElement | undefined
  private wasHidden = false

  constructor(config: {
    root: HTMLElement
    getOpen: () => boolean
    requestClose: () => void
  }) {
    this.root = config.root
    this.getOpen = config.getOpen
    this.requestClose = config.requestClose
  }

  connect(): void {
    if (this.abort) return
    this.abort = new AbortController()
    const { signal } = this.abort
    this.root.addEventListener('keydown', this.onKeyDown, { signal })
    document.addEventListener('focusin', this.onFocusIn, { signal })
    document.addEventListener('pointerdown', this.onPointerDown, { signal })
    this.wasHidden = Boolean(this.root.hidden)
    this.changes = new MutationObserver(() => this.keepFocus())
    this.changes.observe(this.root, { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true })
  }

  syncContext(context: HelpPanelContext | undefined, labels: HelpPanelLabels): void {
    if (!context) return
    if (this.lastContextId !== undefined && this.lastContextId !== context.id && this.getOpen()) {
      this.announcer.announce(labels.contextChanged(context.title))
    }
    this.lastContextId = context.id
  }

  disconnect(): void {
    this.abort?.abort()
    this.abort = undefined
    this.changes?.disconnect()
    this.announcer.dispose()
    this.opener = undefined
    this.focused = undefined
  }

  private keepFocus(): void {
    const hidden = Boolean(this.root.hidden)
    const active = document.activeElement
    const nowhere = !active || active === document.body
    if (hidden !== this.wasHidden) {
      this.wasHidden = hidden
      if (!hidden) {
        if (active instanceof HTMLElement && !nowhere && !this.root.contains(active)) this.opener = active
      } else if (this.root.contains(active) || (nowhere && this.focused)) {
        this.focused = undefined
        if (this.opener?.isConnected) this.opener.focus()
      }
      return
    }
    if (nowhere && this.focused && !this.focused.isConnected) {
      const title = this.root.querySelector<HTMLElement>('.help-panel-title')
      if (title) title.tabIndex = -1
      title?.focus({ preventScroll: true })
    }
  }

  private readonly onFocusIn = (event: FocusEvent): void => {
    const target = event.target as HTMLElement
    if (!this.root.contains(target)) {
      this.focused = undefined
      return
    }
    const from = event.relatedTarget
    if (!this.opener?.isConnected && from instanceof HTMLElement && !this.root.contains(from)) this.opener = from
    this.focused = target
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (event.target instanceof Node && !this.root.contains(event.target)) this.focused = undefined
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && !event.defaultPrevented && this.getOpen()) {
      event.preventDefault()
      this.requestClose()
    }
  }
}
