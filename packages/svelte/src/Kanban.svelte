<script lang="ts">
  import '@umstack/core/css/dropdown'
  import '@umstack/core/css/kanban'
  import { cls, KanbanController, KanbanState } from '@umstack/core'
  import type { KanbanOptions } from '@umstack/core'
  import { onMount, untrack } from 'svelte'
  import type { KanbanProps } from './kanban.js'
  import { useI18n } from './i18n.svelte.js'

  let {
    columns,
    onMove,
    readOnly,
    headingLevel,
    labels,
    i18n: propsI18n,
    label,
    'aria-label': ariaLabel,
    renderCard,
    class: className,
    ...rest
  }: KanbanProps = $props()

  let root: HTMLDivElement
  const contextI18n = useI18n(() => root)
  const resolvedI18n = $derived(propsI18n ?? contextI18n.current)
  const readOptions = (): KanbanOptions => ({ columns, onMove: move => onMove?.(move), readOnly: Boolean(readOnly), headingLevel, labels, i18n: resolvedI18n })
  const board = new KanbanState(untrack(readOptions))
  let version = $state(0)
  let controller: KanbanController | undefined

  // Reads every card, so in-place edits of a reactive list are tracked here, not on each key press.
  const synced = $derived.by(() => {
    board.sync(readOptions())
    return {}
  })
  const view = $derived.by(() => {
    synced
    version
    return { columns: board.columns, menu: board.menu, empty: board.labels.empty }
  })

  onMount(() => {
    const abort = new AbortController()
    controller = new KanbanController(board, root, () => { version++ })
    controller.connect(abort.signal)
    controller.paint()
    return () => abort.abort()
  })
  $effect(() => {
    view
    untrack(() => controller?.paint())
  })

  export function focus(options?: FocusOptions) {
    controller?.focus(options)
  }
</script>

<div
  role="group"
  {...rest}
  bind:this={root}
  class={cls('kanban', className as string | undefined)}
  aria-label={ariaLabel ?? label}
  data-read-only={readOnly ? 'true' : undefined}
>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -- without buttons inside, the keyboard could not scroll the columns -->
  <div class="kanban-columns" tabindex={readOnly ? 0 : undefined}>
    {#each view.columns as column (column.key)}
      <div {...column.attributes} class="kanban-column">
        <div class="kanban-header">
          <div {...column.titleAttributes} class="kanban-title">{column.column.label}</div>
          <span class="kanban-count" aria-hidden="true">{column.countText}</span>
          <span class="kanban-hidden">{column.countLabel}</span>
        </div>
        <ul {...column.listAttributes} class="kanban-list">
          {#each column.cards as item (item.key)}
            <li {...item.attributes} class="kanban-card">
              {#if !readOnly}<button type="button" {...item.handleAttributes} class="kanban-control kanban-handle" tabindex={item.tabIndex}></button>{/if}
              <div class="kanban-content">
                {#if renderCard}
                  {@render renderCard(item.card, item)}
                {:else}
                  {item.card.label}{#if item.card.description}<span class="kanban-description">{item.card.description}</span>{/if}
                {/if}
              </div>
              {#if !readOnly}<button type="button" {...item.menuButtonAttributes} class="kanban-control" tabindex={item.tabIndex}></button>{/if}
            </li>
          {/each}
        </ul>
        <p class="kanban-empty" hidden={column.cards.length > 0}>{view.empty}</p>
      </div>
    {/each}
  </div>
  {#if !readOnly}
    <!-- svelte-ignore a11y_interactive_supports_focus -- the menu items take focus -->
    <div class="kanban-menu dropdown" popover="auto" role="menu" dir={rest.dir ?? (resolvedI18n.hasProvider ? resolvedI18n.direction : undefined)} aria-label={view.menu.label}>
      {#each view.menu.items as item (item.key)}
        <button type="button" {...item.attributes} class="dropdown-item" tabindex="-1">
          {item.label}{#if item.hint}<span class="kanban-menu-hint">{item.hint}</span>{/if}
        </button>
      {/each}
    </div>
  {/if}
</div>
