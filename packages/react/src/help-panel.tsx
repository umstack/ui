import '@umstack/core/css/help-panel'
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
import { useEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

export type {
  HelpPanelArticle,
  HelpPanelContext,
  HelpPanelLabels,
  HelpPanelLink,
  HelpPanelMode,
  HelpPanelOptions,
  HelpPanelShortcut,
}

export interface HelpPanelProps extends HelpPanelOptions, Omit<HTMLAttributes<HTMLElement>, 'children'> {
  ref?: Ref<HTMLElement>
}

export function HelpPanel({
  contexts,
  pageKey,
  open,
  defaultOpen = true,
  mode = 'inline',
  label,
  labels,
  i18n,
  onOpenChange,
  className,
  ref,
  'aria-label': ariaLabel,
  ...rest
}: HelpPanelProps) {
  const contextI18n = useI18n()
  const isControlled = open !== undefined
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const resolvedOpen = isControlled ? open : internalOpen
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState<'current' | 'all'>('current')

  const view = buildHelpPanelView({ contexts, pageKey, labels, i18n: i18n ?? contextI18n }, query, scope)
  const rootRef = useRef<HTMLElement>(null)
  const mergedRef = useMergedRef(rootRef, ref)
  const controllerRef = useRef<HelpPanelController | null>(null)
  const stateRef = useRef({ resolvedOpen, isControlled, onOpenChange })
  stateRef.current = { resolvedOpen, isControlled, onOpenChange }

  const setOpen = (next: boolean) => {
    if (!stateRef.current.isControlled) setInternalOpen(next)
    stateRef.current.onOpenChange?.(next)
  }

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const controller = new HelpPanelController({
      root,
      getOpen: () => stateRef.current.resolvedOpen,
      requestClose: () => setOpen(false),
    })
    controllerRef.current = controller
    controller.connect()
    return () => {
      controller.disconnect()
      controllerRef.current = null
    }
  }, [])

  const viewRef = useRef(view)
  viewRef.current = view

  useEffect(() => {
    controllerRef.current?.syncContext(viewRef.current.context, viewRef.current.labels)
  }, [view.context?.id])

  return (
    <aside
      {...rest}
      ref={mergedRef}
      className={cls('help-panel', className)}
      aria-label={ariaLabel ?? label ?? view.labels.panel}
      data-mode={mode}
      hidden={!resolvedOpen}
    >
      <div className="help-panel-header">
        <div className="help-panel-title-wrap">
          <h2 className="help-panel-title">{view.context?.title ?? view.labels.panel}</h2>
          {view.context?.summary && <p className="help-panel-summary">{view.context.summary}</p>}
        </div>
        <button type="button" className="help-panel-close" aria-label={view.labels.close} onClick={() => setOpen(false)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="help-panel-controls">
        <input
          type="search"
          className="help-panel-search"
          aria-label={view.labels.search}
          placeholder={view.labels.searchPlaceholder}
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
        <div className="help-panel-scope">
          <button
            type="button"
            className="help-panel-scope-btn"
            aria-pressed={scope === 'current' && !view.isSearching}
            onClick={() => setScope('current')}
          >
            {view.labels.currentPage}
          </button>
          <button
            type="button"
            className="help-panel-scope-btn"
            aria-pressed={scope === 'all' || view.isSearching}
            onClick={() => setScope('all')}
          >
            {view.labels.allTopics}
          </button>
        </div>
      </div>

      <div className="help-panel-body">
        {view.articles.length === 0 ? (
          <p className="help-panel-empty">{view.labels.empty}</p>
        ) : (
          <div className="help-panel-articles">
            {view.articles.map(article => (
              <details key={`${article.contextTitle ?? ''}-${article.id}`} className="help-panel-article" open={article.defaultOpen || view.isSearching || undefined}>
                <summary className="help-panel-article-summary">
                  {article.title}
                  {article.contextTitle && <span className="help-panel-article-context">{article.contextTitle}</span>}
                </summary>
                <p className="help-panel-article-body">{article.body}</p>
              </details>
            ))}
          </div>
        )}

        {view.links.length > 0 && !view.isSearching && (
          <div>
            <p className="help-panel-section-heading">{view.labels.linksHeading}</p>
            <ul className="help-panel-links">
              {view.links.map((link, index) => (
                <li key={`${link.href}-${index}`}>
                  <a
                    className="help-panel-link"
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
            <p className="help-panel-section-heading">{view.labels.shortcutsHeading}</p>
            <ul className="help-panel-shortcuts">
              {view.shortcuts.map((sc, index) => (
                <li key={`${sc.keys}-${index}`} className="help-panel-shortcut">
                  <span>{sc.label}</span>
                  <kbd className="help-panel-kbd">{sc.keys}</kbd>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </aside>
  )
}
