import '@umstack/core/css/dropdown'
import '@umstack/core/css/kanban'
import { cls, KanbanController, KanbanState } from '@umstack/core'
import type {
  AccessibilityProps, KanbanCard, KanbanCardView, KanbanColumn, KanbanColumnView, KanbanLabels, KanbanMenuItem, KanbanMove, KanbanMoveEvent, KanbanOptions,
} from '@umstack/core'
import { createEffect, createMemo, createSignal, flush, For, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { useI18n } from './i18n.js'

export { moveKanbanCard } from '@umstack/core'
export type { KanbanCard, KanbanCardView, KanbanColumn, KanbanLabels, KanbanMove, KanbanMoveEvent }

export interface KanbanProps extends KanbanOptions, AccessibilityProps {
  /** Names the board. */
  label?: string
  id?: string
  /** Replaces the label and description of a card. Links, buttons and fields inside keep their own clicks and keys. */
  renderCard?: (card: KanbanCard, view: KanbanCardView) => JSX.Element
  class?: string
  ref?: (el: HTMLDivElement) => void
}

const LOCAL_KEYS = ['columns', 'onMove', 'readOnly', 'headingLevel', 'labels', 'i18n', 'label', 'aria-label', 'renderCard', 'class', 'ref'] as const

/** Rows by key, so that a card keeps its element while its attributes change. */
const byKey = <T extends { key: string }>(rows: readonly T[]) => ({ keys: rows.map(row => row.key), map: new Map(rows.map(row => [row.key, row])) })

export function Kanban(props: KanbanProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(props, ...LOCAL_KEYS)
  const readOptions = (): KanbanOptions => ({
    columns: props.columns,
    onMove: move => props.onMove?.(move),
    readOnly: props.readOnly,
    headingLevel: props.headingLevel,
    labels: props.labels,
    i18n: i18n(),
  })
  const state = untrack(() => new KanbanState(readOptions()))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined
  let controller: KanbanController | undefined
  let painting = false
  // Solid forbids flush() inside effects, where painting happens. It renders those changes by itself.
  const paint = () => {
    painting = true
    try { controller?.paint() } finally { painting = false }
  }

  const synced = createMemo(() => { state.sync(readOptions()); return {} })
  const view = createMemo(() => {
    synced()
    version()
    const { menu } = state
    return { columns: byKey(state.columns), menuLabel: menu.label, items: byKey(menu.items), empty: state.labels.empty }
  })

  createEffect(view, () => untrack(paint))
  onSettled(() => {
    if (!root) return
    const abort = new AbortController()
    controller = new KanbanController(state, root, () => {
      setVersion(value => value + 1)
      if (!painting) flush()
    })
    controller.connect(abort.signal)
    paint()
    return () => { abort.abort(); controller = undefined }
  })

  return (
    <div
      role="group"
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={cls('kanban', props.class)}
      aria-label={props['aria-label'] ?? props.label}
      data-read-only={props.readOnly ? 'true' : undefined}
    >
      <div class="kanban-columns" tabindex={props.readOnly ? 0 : undefined}>
        <For each={view().columns.keys}>{columnKey => {
          const column = createMemo<KanbanColumnView>(previous => view().columns.map.get(columnKey) ?? previous!)
          const cards = createMemo(() => byKey(column().cards))
          return (
            <div {...column().attributes} class="kanban-column">
              <div class="kanban-header">
                <div {...column().titleAttributes} class="kanban-title">{column().column.label}</div>
                <span class="kanban-count" aria-hidden="true">{column().countText}</span>
                <span class="kanban-hidden">{column().countLabel}</span>
              </div>
              <ul {...column().listAttributes} class="kanban-list">
                <For each={cards().keys}>{cardKey => {
                  const item = createMemo<KanbanCardView>(previous => cards().map.get(cardKey) ?? previous!)
                  // Replacing the content while a press moves focus here would cancel its click.
                  const content = createMemo<KanbanCardView>(() => item(), { equals: (a, b) => a.card === b.card && a.pending === b.pending })
                  return (
                    <li {...item().attributes} class="kanban-card">
                      <Show when={!props.readOnly}>
                        <button type="button" {...item().handleAttributes} class="kanban-control kanban-handle" tabindex={item().tabIndex} />
                      </Show>
                      <div class="kanban-content">
                        <Show
                          when={props.renderCard}
                          fallback={<>
                            {item().card.label}
                            <Show when={item().card.description}><span class="kanban-description">{item().card.description}</span></Show>
                          </>}
                        >
                          {props.renderCard!(content().card, content())}
                        </Show>
                      </div>
                      <Show when={!props.readOnly}>
                        <button type="button" {...item().menuButtonAttributes} class="kanban-control" tabindex={item().tabIndex} />
                      </Show>
                    </li>
                  )
                }}</For>
              </ul>
              <p class="kanban-empty" hidden={column().cards.length > 0}>{view().empty}</p>
            </div>
          )
        }}</For>
      </div>
      <Show when={!props.readOnly}>
        <div class="kanban-menu dropdown" popover="auto" role="menu" dir={i18n().hasProvider ? i18n().direction : undefined} aria-label={view().menuLabel}>
          <For each={view().items.keys}>{key => {
            const item = createMemo<KanbanMenuItem>(previous => view().items.map.get(key) ?? previous!)
            return (
              <button type="button" {...item().attributes} class="dropdown-item" tabindex={-1}>
                {item().label}
                <Show when={item().hint}><span class="kanban-menu-hint">{item().hint}</span></Show>
              </button>
            )
          }}</For>
        </div>
      </Show>
    </div>
  )
}
