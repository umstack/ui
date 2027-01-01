import '@umstack/core/css/table-of-contents'
import { createEffect, createMemo, createSignal, For, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import {
  acceptsSelection,
  cls,
  flattenTocItems,
  resolveTocActiveId,
  TableOfContentsController,
  type FlatTocItem,
  type TableOfContentsOptions,
  type TocItem,
} from '@umstack/core'
import { useI18n } from './i18n.js'

export type { FlatTocItem, TableOfContentsOptions, TocItem }

export interface TableOfContentsProps
  extends TableOfContentsOptions, Omit<JSX.HTMLAttributes<HTMLElement>, 'title' | 'children' | 'class'> {
  class?: string
}

export function TableOfContents(props: TableOfContentsProps) {
  const i18n = useI18n()
  const rest = omit(props, 'items', 'label', 'title', 'activeId', 'defaultActiveId', 'offset', 'onActiveChange', 'class', 'aria-label')
  const flat = createMemo(() => flattenTocItems(props.items))
  const flatIds = createMemo(() => flat().map(item => item.id), {
    equals: (a, b) => a.length === b.length && a.every((id, i) => id === b[i]),
  })
  const flatMap = createMemo(() => new Map(flat().map(item => [item.id, item])))
  const [internalId, setInternalId] = createSignal<string | undefined>(untrack(() => props.defaultActiveId))
  const resolvedId = createMemo(() => resolveTocActiveId(flat(), props.activeId, internalId()))
  let controller: TableOfContentsController | undefined

  const selectId = (id: string) => {
    if (untrack(() => props.activeId) === undefined) setInternalId(id)
    untrack(() => props.onActiveChange)?.(id)
  }

  onSettled(() => {
    controller = new TableOfContentsController({
      getItems: () => untrack(flat),
      getOffset: () => untrack(() => props.offset ?? 96),
      onActive: selectId,
    })
    controller.connect()
    return () => {
      controller?.disconnect()
      controller = undefined
    }
  })

  createEffect(
    () => [flat(), props.offset] as const,
    () => controller?.refresh(),
  )

  return (
    <nav {...rest} class={cls('toc', props.class)} aria-label={props['aria-label'] ?? props.label ?? i18n().t('navigation.onThisPage', 'On this page')}>
      <Show when={props.title}>
        <p class="toc-title">{props.title}</p>
      </Show>
      <ol class="toc-list">
        <For each={flatIds()}>{id => {
          const item = () => flatMap().get(id)!
          const active = () => id === resolvedId()
          return (
            <li class="toc-item">
              <a
                class="toc-link"
                href={`#${id}`}
                data-id={id}
                data-depth={item().depth > 0 ? String(item().depth) : undefined}
                data-active={active() ? 'true' : undefined}
                aria-current={active() ? 'location' : undefined}
                onClick={event => { if (acceptsSelection(event)) controller?.choose(id) }}
              >{item().label}</a>
            </li>
          )
        }}</For>
      </ol>
    </nav>
  )
}
