import '@umstack/core/css/table-of-contents'
import { on, ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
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

export interface TableOfContentsProps extends TableOfContentsOptions {
  class?: string
  mix?: MixValue<HTMLElement>
}

export function TableOfContents(handle: Handle<TableOfContentsProps>) {
  const i18n = useI18n(handle)
  let internalId = handle.props.defaultActiveId
  let controller: TableOfContentsController | undefined
  let latestFlat = flattenTocItems(handle.props.items)

  const selectId = (id: string) => {
    if (handle.props.activeId === undefined) {
      internalId = id
      if (!handle.signal.aborted) void handle.update()
    }
    handle.props.onActiveChange?.(id)
  }

  const bindNav = ref((_node: HTMLElement, signal) => {
    controller = new TableOfContentsController({
      getItems: () => latestFlat,
      getOffset: () => handle.props.offset ?? 96,
      onActive: selectId,
    })
    controller.connect()
    signal.addEventListener('abort', () => {
      controller?.disconnect()
      controller = undefined
    }, { once: true })
  })

  const onNavClick = on<HTMLElement, 'click'>('click', event => {
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('.toc-link')
    if (link?.dataset.id && acceptsSelection(event)) controller?.choose(link.dataset.id)
  })

  return () => {
    const props = handle.props
    latestFlat = flattenTocItems(props.items)
    const active = resolveTocActiveId(latestFlat, props.activeId, internalId)
    const mix = props.mix
      ? (Array.isArray(props.mix) ? [bindNav, onNavClick, ...props.mix] : [bindNav, onNavClick, props.mix])
      : [bindNav, onNavClick]
    handle.queueTask(() => controller?.refresh())

    return (
      <nav class={cls('toc', props.class)} aria-label={props.label ?? i18n().t('navigation.onThisPage', 'On this page')} mix={mix}>
        {props.title && <p class="toc-title">{props.title}</p>}
        <ol class="toc-list">
          {latestFlat.map(item => {
            const isActive = item.id === active
            return (
              <li key={item.id} class="toc-item">
                <a
                  class="toc-link"
                  href={`#${item.id}`}
                  data-id={item.id}
                  data-depth={item.depth > 0 ? String(item.depth) : undefined}
                  data-active={isActive ? 'true' : undefined}
                  aria-current={isActive ? 'location' : undefined}
                >
                  {item.label}
                </a>
              </li>
            )
          })}
        </ol>
      </nav>
    )
  }
}
