import '@umstack/core/css/help-panel'
import { on, ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import {
  buildHelpPanelView,
  cls,
  HelpPanelController,
  type HelpPanelArticle,
  type HelpPanelContext,
  type HelpPanelLabels,
  type HelpPanelLink,
  type HelpPanelMode,
  type HelpPanelOptions,
  type HelpPanelShortcut,
} from '@umstack/core'
import { useI18n } from './i18n.js'

export type {
  HelpPanelArticle,
  HelpPanelContext,
  HelpPanelLabels,
  HelpPanelLink,
  HelpPanelMode,
  HelpPanelOptions,
  HelpPanelShortcut,
}

export interface HelpPanelProps extends HelpPanelOptions {
  class?: string
  mix?: MixValue<HTMLElement>
}

export function HelpPanel(handle: Handle<HelpPanelProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  let internalOpen = handle.props.defaultOpen ?? true
  let query = ''
  let scope: 'current' | 'all' = 'current'
  let controller: HelpPanelController | undefined

  const getOpen = () => (handle.props.open !== undefined ? handle.props.open : internalOpen)
  const setOpen = (next: boolean) => {
    if (handle.props.open === undefined) {
      internalOpen = next
      if (!handle.signal.aborted) void handle.update()
    }
    handle.props.onOpenChange?.(next)
  }

  const bindAside = ref((node: HTMLElement, signal) => {
    controller = new HelpPanelController({ root: node, getOpen, requestClose: () => setOpen(false) })
    controller.connect()
    signal.addEventListener('abort', () => {
      controller?.disconnect()
      controller = undefined
    }, { once: true })
  })

  const onSearchInput = on<HTMLInputElement, 'input'>('input', event => {
    query = event.currentTarget.value
    void handle.update()
  })

  const onCloseClick = on<HTMLButtonElement, 'click'>('click', () => setOpen(false))
  const onCurrentClick = on<HTMLButtonElement, 'click'>('click', () => { scope = 'current'; void handle.update() })
  const onAllClick = on<HTMLButtonElement, 'click'>('click', () => { scope = 'all'; void handle.update() })

  return () => {
    const props = handle.props
    const open = getOpen()
    const view = buildHelpPanelView(options(), query, scope)
    const mix = props.mix
      ? (Array.isArray(props.mix) ? [bindAside, ...props.mix] : [bindAside, props.mix])
      : bindAside
    handle.queueTask(() => controller?.syncContext(view.context, view.labels))

    return (
      <aside
        class={cls('help-panel', props.class)}
        aria-label={props.label ?? view.labels.panel}
        data-mode={props.mode ?? 'inline'}
        hidden={!open}
        mix={mix}
      >
        <div class="help-panel-header">
          <div class="help-panel-title-wrap">
            <h2 class="help-panel-title">{view.context?.title ?? view.labels.panel}</h2>
            {view.context?.summary && <p class="help-panel-summary">{view.context.summary}</p>}
          </div>
          <button type="button" class="help-panel-close" aria-label={view.labels.close} mix={onCloseClick}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div class="help-panel-controls">
          <input
            type="search"
            class="help-panel-search"
            aria-label={view.labels.search}
            placeholder={view.labels.searchPlaceholder}
            value={query}
            mix={onSearchInput}
          />
          <div class="help-panel-scope">
            <button
              type="button"
              class="help-panel-scope-btn"
              aria-pressed={scope === 'current' && !view.isSearching ? 'true' : 'false'}
              mix={onCurrentClick}
            >
              {view.labels.currentPage}
            </button>
            <button
              type="button"
              class="help-panel-scope-btn"
              aria-pressed={scope === 'all' || view.isSearching ? 'true' : 'false'}
              mix={onAllClick}
            >
              {view.labels.allTopics}
            </button>
          </div>
        </div>

        <div class="help-panel-body">
          {view.articles.length === 0 ? (
            <p class="help-panel-empty">{view.labels.empty}</p>
          ) : (
            <div class="help-panel-articles">
              {view.articles.map(article => (
                <details key={`${article.contextTitle ?? ''}-${article.id}`} class="help-panel-article" open={article.defaultOpen || view.isSearching || undefined}>
                  <summary class="help-panel-article-summary">
                    {article.title}
                    {article.contextTitle && <span class="help-panel-article-context">{article.contextTitle}</span>}
                  </summary>
                  <p class="help-panel-article-body">{article.body}</p>
                </details>
              ))}
            </div>
          )}

          {view.links.length > 0 && !view.isSearching && (
            <div>
              <p class="help-panel-section-heading">{view.labels.linksHeading}</p>
              <ul class="help-panel-links">
                {view.links.map((link, index) => (
                  <li key={`${link.href}-${index}`}>
                    <a
                      class="help-panel-link"
                      href={link.href}
                      target={link.external ? '_blank' : undefined}
                      rel={link.external ? 'noopener noreferrer' : undefined}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {view.shortcuts.length > 0 && !view.isSearching && (
            <div>
              <p class="help-panel-section-heading">{view.labels.shortcutsHeading}</p>
              <ul class="help-panel-shortcuts">
                {view.shortcuts.map((sc, index) => (
                  <li key={`${sc.keys}-${index}`} class="help-panel-shortcut">
                    <span>{sc.label}</span>
                    <kbd class="help-panel-kbd">{sc.keys}</kbd>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </aside>
    )
  }
}
