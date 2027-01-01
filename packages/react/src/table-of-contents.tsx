import '@umstack/core/css/table-of-contents'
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
import { useEffect, useMemo, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import { useI18n } from './i18n.js'

export type { FlatTocItem, TableOfContentsOptions, TocItem }

export interface TableOfContentsProps extends TableOfContentsOptions, Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'> {
  ref?: Ref<HTMLElement>
}

export function TableOfContents({
  items,
  label,
  title,
  activeId,
  defaultActiveId,
  offset = 96,
  onActiveChange,
  className,
  ref,
  'aria-label': ariaLabel,
  ...rest
}: TableOfContentsProps) {
  const i18n = useI18n()
  const flat = useMemo(() => flattenTocItems(items), [items])
  const isControlled = activeId !== undefined
  const [internalId, setInternalId] = useState(defaultActiveId)
  const resolvedId = resolveTocActiveId(flat, activeId, internalId)

  const latestRef = useRef({ flat, offset, isControlled, onActiveChange })
  latestRef.current = { flat, offset, isControlled, onActiveChange }

  const selectId = (id: string) => {
    if (!latestRef.current.isControlled) setInternalId(id)
    latestRef.current.onActiveChange?.(id)
  }

  const controllerRef = useRef<TableOfContentsController | null>(null)

  useEffect(() => {
    const controller = new TableOfContentsController({
      getItems: () => latestRef.current.flat,
      getOffset: () => latestRef.current.offset,
      onActive: selectId,
    })
    controllerRef.current = controller
    controller.connect()
    return () => {
      controller.disconnect()
      controllerRef.current = null
    }
  }, [])

  useEffect(() => {
    controllerRef.current?.refresh()
  }, [flat, offset])

  return (
    <nav {...rest} ref={ref} className={cls('toc', className)} aria-label={ariaLabel ?? label ?? i18n.t('navigation.onThisPage', 'On this page')}>
      {title && <p className="toc-title">{title}</p>}
      <ol className="toc-list">
        {flat.map(item => {
          const active = item.id === resolvedId
          return (
            <li key={item.id} className="toc-item">
              <a
                className="toc-link"
                href={`#${item.id}`}
                data-id={item.id}
                data-depth={item.depth > 0 ? String(item.depth) : undefined}
                data-active={active ? 'true' : undefined}
                aria-current={active ? 'location' : undefined}
                onClick={event => { if (acceptsSelection(event)) controllerRef.current?.choose(item.id) }}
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
