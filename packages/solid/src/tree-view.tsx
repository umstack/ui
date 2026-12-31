import '@umstack/core/css/tree-view'
import { cls, TreeController, TreeState } from '@umstack/core'
import type { AccessibilityProps, TreeItem, TreeOptions, TreeRow } from '@umstack/core'
import { createEffect, createMemo, createSignal, flush, For, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { useI18n } from './i18n.js'

export type { TreeItem, TreeRow }

export interface TreeViewProps extends TreeOptions, AccessibilityProps {
  label?: string
  /** Replaces the label and description. Keep it free of controls: a tree item has no inner tab stops. */
  renderItem?: (item: TreeItem, row: TreeRow) => JSX.Element
  class?: string
  ref?: (el: HTMLDivElement) => void
}

const LOCAL_KEYS = [
  'items', 'expandedKeys', 'defaultExpandedKeys', 'selectionMode', 'selectedKeys', 'defaultSelectedKeys', 'disabledKeys', 'disabled',
  'disallowEmptySelection', 'loadChildren', 'loadingContent', 'loadedContent', 'errorContent', 'emptyContent', 'i18n',
  'onExpandedChange', 'onSelectionChange', 'onAction',
  'label', 'aria-label', 'aria-labelledby', 'aria-describedby', 'renderItem', 'class', 'ref',
] as const

export function TreeView(props: TreeViewProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(props, ...LOCAL_KEYS)
  const readOptions = (): TreeOptions => ({
    items: props.items,
    expandedKeys: props.expandedKeys,
    defaultExpandedKeys: props.defaultExpandedKeys,
    selectionMode: props.selectionMode,
    selectedKeys: props.selectedKeys,
    defaultSelectedKeys: props.defaultSelectedKeys,
    disabledKeys: props.disabledKeys,
    disabled: props.disabled,
    disallowEmptySelection: props.disallowEmptySelection,
    loadChildren: props.loadChildren,
    loadingContent: props.loadingContent,
    loadedContent: props.loadedContent,
    errorContent: props.errorContent,
    emptyContent: props.emptyContent,
    i18n: i18n(),
    onExpandedChange: keys => props.onExpandedChange?.(keys),
    onSelectionChange: keys => props.onSelectionChange?.(keys),
    onAction: key => props.onAction?.(key),
  })
  const state = untrack(() => new TreeState(readOptions()))
  const [version, setVersion] = createSignal(0)
  let tree: HTMLDivElement | undefined
  let controller: TreeController | undefined
  let painting = false
  // Solid forbids flush() inside effects, where painting happens. It renders those changes by itself.
  const paint = () => {
    painting = true
    try { controller?.paint() } finally { painting = false }
  }

  // Indexing reads every item, so it follows the props and not each key press.
  const synced = createMemo(() => { state.sync(readOptions()); return {} })
  const view = createMemo(() => {
    synced()
    version()
    const { rows } = state
    return { rows, keys: rows.map(row => row.key), byKey: new Map(rows.map(row => [row.key, row])), announcement: state.announcement, emptyText: state.emptyText }
  })

  createEffect(view, () => untrack(paint))
  onSettled(() => {
    if (!tree) return
    const abort = new AbortController()
    controller = new TreeController(state, tree, () => {
      setVersion(value => value + 1)
      if (!painting) flush()
    })
    controller.connect(abort.signal)
    paint()
    return () => { abort.abort(); controller = undefined }
  })

  return (
    <div
      {...rest}
      ref={node => untrack(() => props.ref?.(node))}
      class={cls('tree-view', props.class)}
      data-disabled={props.disabled ? 'true' : undefined}
    >
      <div
        ref={node => { tree = node }}
        class="tree-view-items"
        role="tree"
        aria-label={props['aria-label'] ?? props.label}
        aria-labelledby={props['aria-labelledby']}
        aria-describedby={props['aria-describedby']}
        aria-multiselectable={props.selectionMode === 'multiple' ? 'true' : undefined}
        aria-disabled={props.disabled ? 'true' : undefined}
        hidden={!view().rows.length}
      >
        <For each={view().keys}>{key => {
          const row = createMemo<TreeRow>(previous => view().byKey.get(key) ?? previous!)
          // Replacing the content while a press moves focus here would cancel its click.
          const contentRow = createMemo<TreeRow>(() => row(), {
            equals: (a, b) => a.item === b.item && a.level === b.level && a.expanded === b.expanded && a.selected === b.selected
              && a.disabled === b.disabled && a.expandable === b.expandable,
          })
          return (
            <div
              {...row().attributes}
              class="tree-view-item"
              tabindex={row().kind === 'loading' ? undefined : row().tabIndex}
              style={{ '--tree-view-level': String(row().level) } as JSX.CSSProperties}
            >
              <span {...row().toggleAttributes} class="tree-view-toggle" />
              <span class="tree-view-content">
                <Show
                  when={row().kind === 'item' && props.renderItem}
                  fallback={<>
                    {row().text}
                    <Show when={row().kind === 'item' && row().item.description}>
                      <span class="tree-view-description">{row().item.description}</span>
                    </Show>
                  </>}
                >
                  {props.renderItem!(contentRow().item, contentRow())}
                </Show>
              </span>
            </div>
          )
        }}</For>
      </div>
      <div class="tree-view-empty" hidden={view().rows.length > 0}>{view().emptyText}</div>
      <span class="tree-view-announcement" role="status">{view().announcement}</span>
    </div>
  )
}
