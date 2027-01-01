import '@umstack/core/css/help-panel'
import { createEffect, createMemo, createSignal, For, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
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

export interface HelpPanelProps extends HelpPanelOptions, Omit<JSX.HTMLAttributes<HTMLElement>, 'children' | 'class'> {
  class?: string
}

export function HelpPanel(props: HelpPanelProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(props, 'contexts', 'pageKey', 'open', 'defaultOpen', 'mode', 'label', 'labels', 'i18n', 'onOpenChange', 'class', 'aria-label')
  const [internalOpen, setInternalOpen] = createSignal(untrack(() => props.defaultOpen ?? true))
  const resolvedOpen = () => (props.open !== undefined ? props.open : internalOpen())
  const [query, setQuery] = createSignal('')
  const [scope, setScope] = createSignal<'current' | 'all'>('current')
  let asideEl: HTMLElement | undefined
  let controller: HelpPanelController | undefined

  const view = createMemo(() =>
    buildHelpPanelView({ contexts: props.contexts, pageKey: props.pageKey, labels: props.labels, i18n: i18n() }, query(), scope()),
  )

  const setOpen = (next: boolean) => {
    if (untrack(() => props.open) === undefined) setInternalOpen(next)
    untrack(() => props.onOpenChange)?.(next)
  }

  onSettled(() => {
    if (!asideEl) return
    controller = new HelpPanelController({
      root: asideEl,
      getOpen: () => untrack(resolvedOpen),
      requestClose: () => setOpen(false),
    })
    controller.connect()
    return () => {
      controller?.disconnect()
      controller = undefined
    }
  })

  createEffect(
    () => [view().context, view().labels] as const,
    ([ctx, lbls]) => controller?.syncContext(ctx, lbls),
  )

  return (
    <aside
      {...rest}
      ref={el => { asideEl = el }}
      class={cls('help-panel', props.class)}
      aria-label={props['aria-label'] ?? props.label ?? view().labels.panel}
      data-mode={props.mode ?? 'inline'}
      hidden={!resolvedOpen()}
    >
      <div class="help-panel-header">
        <div class="help-panel-title-wrap">
          <h2 class="help-panel-title">{view().context?.title ?? view().labels.panel}</h2>
          <Show when={view().context?.summary}>
            <p class="help-panel-summary">{view().context!.summary}</p>
          </Show>
        </div>
        <button type="button" class="help-panel-close" aria-label={view().labels.close} onClick={() => setOpen(false)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div class="help-panel-controls">
        <input
          type="search"
          class="help-panel-search"
          aria-label={view().labels.search}
          placeholder={view().labels.searchPlaceholder}
          value={query()}
          onInput={e => setQuery(e.currentTarget.value)}
        />
        <div class="help-panel-scope">
          <button
            type="button"
            class="help-panel-scope-btn"
            aria-pressed={scope() === 'current' && !view().isSearching ? 'true' : 'false'}
            onClick={() => setScope('current')}
          >{view().labels.currentPage}</button>
          <button
            type="button"
            class="help-panel-scope-btn"
            aria-pressed={scope() === 'all' || view().isSearching ? 'true' : 'false'}
            onClick={() => setScope('all')}
          >{view().labels.allTopics}</button>
        </div>
      </div>

      <div class="help-panel-body">
        <Show
          when={view().articles.length > 0}
          fallback={<p class="help-panel-empty">{view().labels.empty}</p>}
        >
          <div class="help-panel-articles">
            <For each={view().articles}>{article => (
              <details class="help-panel-article" open={article.defaultOpen || view().isSearching || undefined}>
                <summary class="help-panel-article-summary">
                  {article.title}
                  <Show when={article.contextTitle}><span class="help-panel-article-context">{article.contextTitle}</span></Show>
                </summary>
                <p class="help-panel-article-body">{article.body}</p>
              </details>
            )}</For>
          </div>
        </Show>

        <Show when={view().links.length > 0 && !view().isSearching}>
          <div>
            <p class="help-panel-section-heading">{view().labels.linksHeading}</p>
            <ul class="help-panel-links">
              <For each={view().links}>{link => (
                <li>
                  <a
                    class="help-panel-link"
                    href={link.href}
                    target={link.external ? '_blank' : undefined}
                    rel={link.external ? 'noopener noreferrer' : undefined}
                  >{link.label}</a>
                </li>
              )}</For>
            </ul>
          </div>
        </Show>

        <Show when={view().shortcuts.length > 0 && !view().isSearching}>
          <div>
            <p class="help-panel-section-heading">{view().labels.shortcutsHeading}</p>
            <ul class="help-panel-shortcuts">
              <For each={view().shortcuts}>{sc => (
                <li class="help-panel-shortcut">
                  <span>{sc.label}</span>
                  <kbd class="help-panel-kbd">{sc.keys}</kbd>
                </li>
              )}</For>
            </ul>
          </div>
        </Show>
      </div>
    </aside>
  )
}
