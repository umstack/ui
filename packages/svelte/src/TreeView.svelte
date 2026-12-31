<script lang="ts">
  import '@umstack/core/css/tree-view'
  import { cls, TreeController, TreeState } from '@umstack/core'
  import type { TreeOptions } from '@umstack/core'
  import { onMount, untrack } from 'svelte'
  import type { TreeViewProps } from './tree-view.js'
  import { useI18n } from './i18n.svelte.js'

  let {
    items,
    expandedKeys = $bindable<string[] | undefined>(undefined),
    defaultExpandedKeys,
    selectionMode,
    selectedKeys = $bindable<string[] | undefined>(undefined),
    defaultSelectedKeys,
    disabledKeys,
    disabled,
    disallowEmptySelection,
    loadChildren,
    loadingContent,
    loadedContent,
    errorContent,
    emptyContent,
    onExpandedChange,
    onSelectionChange,
    onAction,
    label,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    renderItem,
    i18n: propsI18n,
    class: className,
    ...rest
  }: TreeViewProps = $props()

  let treeElement: HTMLDivElement
  const contextI18n = useI18n(() => treeElement)
  const resolvedI18n = $derived(propsI18n ?? contextI18n.current)

  const readOptions = (): TreeOptions => ({
    items,
    expandedKeys,
    defaultExpandedKeys,
    selectionMode,
    selectedKeys,
    defaultSelectedKeys,
    disabledKeys,
    disabled: Boolean(disabled),
    disallowEmptySelection,
    loadChildren,
    loadingContent,
    loadedContent,
    errorContent,
    emptyContent,
    i18n: resolvedI18n,
    onExpandedChange: (keys) => {
      expandedKeys = keys
      onExpandedChange?.(keys)
    },
    onSelectionChange: (keys) => {
      selectedKeys = keys
      onSelectionChange?.(keys)
    },
    onAction: (key) => onAction?.(key),
  })

  const tree = new TreeState(untrack(readOptions))
  let version = $state(0)
  let controller: TreeController | undefined

  // Indexing reads every item, so in-place edits of a reactive list are tracked here, not on each key press.
  const synced = $derived.by(() => {
    tree.sync(readOptions())
    return {}
  })
  const view = $derived.by(() => {
    synced
    version
    return { rows: tree.rows, announcement: tree.announcement, emptyText: tree.emptyText }
  })

  onMount(() => {
    const abort = new AbortController()
    controller = new TreeController(tree, treeElement, () => { version++ })
    controller.connect(abort.signal)
    controller.paint()
    return () => abort.abort()
  })
  $effect(() => {
    view
    untrack(() => controller?.paint())
  })

  export function focus(options?: FocusOptions) {
    controller?.focus(undefined, options)
  }
</script>

<div {...rest} class={cls('tree-view', className as string | undefined)} data-disabled={disabled ? 'true' : undefined}>
  <!-- svelte-ignore a11y_interactive_supports_focus -- the tree items take focus -->
  <div
    bind:this={treeElement}
    class="tree-view-items"
    role="tree"
    aria-label={ariaLabel ?? label}
    aria-labelledby={ariaLabelledby}
    aria-describedby={ariaDescribedby}
    aria-multiselectable={selectionMode === 'multiple' || undefined}
    aria-disabled={disabled || undefined}
    hidden={!view.rows.length}
  >
    {#each view.rows as row (row.key)}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -- the treeitem role comes from row.attributes -->
      <div
        {...row.attributes}
        class="tree-view-item"
        tabindex={row.kind === 'loading' ? undefined : row.tabIndex}
        style:--tree-view-level={row.level}
      >
        <span {...row.toggleAttributes} class="tree-view-toggle"></span>
        <span class="tree-view-content">
          {#if row.kind === 'item' && renderItem}
            {@render renderItem(row.item, row)}
          {:else}
            {row.text}{#if row.kind === 'item' && row.item.description}<span class="tree-view-description">{row.item.description}</span>{/if}
          {/if}
        </span>
      </div>
    {/each}
  </div>
  <div class="tree-view-empty" hidden={view.rows.length > 0}>{view.emptyText}</div>
  <span class="tree-view-announcement" role="status">{view.announcement}</span>
</div>
