import '@umstack/core/css/dropdown'
import '@umstack/core/css/kanban'
import { ref } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import { cls, KanbanController, KanbanState } from '@umstack/core'
import type { KanbanCard, KanbanCardView, KanbanColumn, KanbanLabels, KanbanMove, KanbanMoveEvent, KanbanOptions } from '@umstack/core'
import { useI18n } from './i18n.js'

export { moveKanbanCard } from '@umstack/core'
export type { KanbanCard, KanbanCardView, KanbanColumn, KanbanLabels, KanbanMove, KanbanMoveEvent }

export interface KanbanProps extends KanbanOptions {
  /** Names the board. */
  label?: string
  id?: string
  dir?: 'ltr' | 'rtl' | 'auto'
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  /** Replaces the label and description of a card. Links, buttons and fields inside keep their own clicks and keys. */
  renderCard?: (card: KanbanCard, view: KanbanCardView) => RemixNode
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function Kanban(handle: Handle<KanbanProps>) {
  const contextI18n = useI18n(handle)
  const state = new KanbanState({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  let controller: KanbanController | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    controller = new KanbanController(state, node, () => { if (!handle.signal.aborted) void handle.update() })
    controller.connect(signal)
    signal.addEventListener('abort', () => { controller = undefined }, { once: true })
  })

  return () => {
    const { props } = handle
    const { readOnly, renderCard } = props
    const resolvedI18n = props.i18n ?? contextI18n()
    state.sync({ ...props, i18n: resolvedI18n })
    const { menu } = state
    handle.queueTask(() => controller?.paint())
    return (
      <div
        id={props.id}
        class={cls('kanban', props.class)}
        role="group"
        aria-label={props['aria-label'] ?? props.label}
        aria-labelledby={props['aria-labelledby']}
        aria-describedby={props['aria-describedby']}
        data-read-only={readOnly ? 'true' : undefined}
        mix={[bind, props.mix]}
      >
        <div class="kanban-columns" tabIndex={readOnly ? 0 : undefined}>
          {state.columns.map(column => (
            <div key={column.key} {...column.attributes} class="kanban-column">
              <div class="kanban-header">
                <div {...column.titleAttributes} class="kanban-title">{column.column.label}</div>
                <span class="kanban-count" aria-hidden="true">{column.countText}</span>
                <span class="kanban-hidden">{column.countLabel}</span>
              </div>
              <ul {...column.listAttributes} class="kanban-list">
                {column.cards.map(item => (
                  <li key={item.key} {...item.attributes} class="kanban-card">
                    {!readOnly && <button type="button" {...item.handleAttributes} class="kanban-control kanban-handle" tabIndex={item.tabIndex} />}
                    <div class="kanban-content">
                      {renderCard ? renderCard(item.card, item) : item.card.label}
                      {!renderCard && item.card.description && <span class="kanban-description">{item.card.description}</span>}
                    </div>
                    {!readOnly && <button type="button" {...item.menuButtonAttributes} class="kanban-control" tabIndex={item.tabIndex} />}
                  </li>
                ))}
              </ul>
              <p class="kanban-empty" hidden={column.cards.length > 0}>{state.labels.empty}</p>
            </div>
          ))}
        </div>
        {!readOnly && (
          <div class="kanban-menu dropdown" dir={props.dir ?? (resolvedI18n.hasProvider ? resolvedI18n.direction : undefined)} popover="auto" role="menu" aria-label={menu.label}>
            {menu.items.map(item => (
              <button key={item.key} type="button" {...item.attributes} class="dropdown-item" tabIndex={-1}>
                {item.label}
                {item.hint && <span class="kanban-menu-hint">{item.hint}</span>}
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }
}
