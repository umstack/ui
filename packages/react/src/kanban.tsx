import '@umstack/core/css/dropdown'
import '@umstack/core/css/kanban'
import { cls, KanbanController, KanbanState } from '@umstack/core'
import type { KanbanCard, KanbanCardView, KanbanColumn, KanbanLabels, KanbanMove, KanbanMoveEvent, KanbanOptions } from '@umstack/core'
import { useEffect, useLayoutEffect, useReducer, useRef, useState, type HTMLAttributes, type ReactNode, type Ref } from 'react'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

export { moveKanbanCard } from '@umstack/core'
export type { KanbanCard, KanbanCardView, KanbanColumn, KanbanLabels, KanbanMove, KanbanMoveEvent }

export interface KanbanProps extends KanbanOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Names the board. */
  label?: string
  /** Replaces the label and description of a card. Links, buttons and fields inside keep their own clicks and keys. */
  renderCard?: (card: KanbanCard, view: KanbanCardView) => ReactNode
  ref?: Ref<HTMLDivElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function Kanban(props: KanbanProps) {
  const {
    columns, onMove, readOnly, headingLevel, labels, i18n: propsI18n,
    label, 'aria-label': ariaLabel, renderCard, className, ref, ...rest
  } = props
  const contextI18n = useI18n()
  const resolvedI18n = propsI18n ?? contextI18n
  const options: KanbanOptions = { columns, onMove, readOnly, headingLevel, labels, i18n: resolvedI18n }
  const [state] = useState(() => new KanbanState(options))
  const [, rerender] = useReducer((count: number) => count + 1, 0)
  const rootRef = useRef<HTMLDivElement>(null)
  const mergedRef = useMergedRef(rootRef, ref)
  const controllerRef = useRef<KanbanController | null>(null)
  const committedProps = useRef(props)
  const committedI18n = useRef(resolvedI18n)
  // React may discard this render, so new props reach the live state only after the commit.
  const view = committedProps.current === props && committedI18n.current === resolvedI18n ? state : state.fork(options)

  useIsomorphicLayoutEffect(() => {
    const abort = new AbortController()
    const controller = new KanbanController(state, rootRef.current!, rerender)
    controllerRef.current = controller
    controller.connect(abort.signal)
    return () => { abort.abort(); controllerRef.current = null }
  }, [state])
  useIsomorphicLayoutEffect(() => {
    if (committedProps.current !== props || committedI18n.current !== resolvedI18n) {
      committedProps.current = props
      committedI18n.current = resolvedI18n
      state.sync(options)
    }
    controllerRef.current?.paint()
  })

  const { menu } = view
  return (
    <div
      role="group"
      {...rest}
      ref={mergedRef}
      className={cls('kanban', className)}
      aria-label={ariaLabel ?? label}
      data-read-only={readOnly ? 'true' : undefined}
    >
      <div className="kanban-columns" tabIndex={readOnly ? 0 : undefined}>
        {view.columns.map(column => (
          <div key={column.key} {...column.attributes} className="kanban-column">
            <div className="kanban-header">
              <div {...column.titleAttributes} className="kanban-title">{column.column.label}</div>
              <span className="kanban-count" aria-hidden="true">{column.countText}</span>
              <span className="kanban-hidden">{column.countLabel}</span>
            </div>
            <ul {...column.listAttributes} className="kanban-list">
              {column.cards.map(item => (
                <li key={item.key} {...item.attributes} className="kanban-card">
                  {!readOnly && <button type="button" {...item.handleAttributes} className="kanban-control kanban-handle" tabIndex={item.tabIndex} />}
                  <div className="kanban-content">
                    {renderCard ? renderCard(item.card, item) : (
                      <>
                        {item.card.label}
                        {item.card.description && <span className="kanban-description">{item.card.description}</span>}
                      </>
                    )}
                  </div>
                  {!readOnly && <button type="button" {...item.menuButtonAttributes} className="kanban-control" tabIndex={item.tabIndex} />}
                </li>
              ))}
            </ul>
            <p className="kanban-empty" hidden={column.cards.length > 0}>{view.labels.empty}</p>
          </div>
        ))}
      </div>
      {!readOnly && (
        <div className="kanban-menu dropdown" popover="auto" role="menu" aria-label={menu.label}>
          {menu.items.map(item => (
            <button key={item.key} type="button" {...item.attributes} className="dropdown-item" tabIndex={-1}>
              {item.label}
              {item.hint && <span className="kanban-menu-hint">{item.hint}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
