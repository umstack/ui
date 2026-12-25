import '@umstack/core/css/tree-view'
import { ref } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import { cls, TreeController, TreeState } from '@umstack/core'
import type { TreeItem, TreeOptions, TreeRow } from '@umstack/core'
import { useI18n } from './i18n.js'

export type { TreeItem, TreeRow }

export interface TreeViewProps extends TreeOptions {
  label?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  /** Replaces the label and description. Keep it free of controls: a tree item has no inner tab stops. */
  renderItem?: (item: TreeItem, row: TreeRow) => RemixNode
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function TreeView(handle: Handle<TreeViewProps>) {
  const contextI18n = useI18n(handle)
  const state = new TreeState({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  let controller: TreeController | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    controller = new TreeController(state, node, () => { if (!handle.signal.aborted) void handle.update() })
    controller.connect(signal)
    signal.addEventListener('abort', () => { controller = undefined }, { once: true })
  })

  return () => {
    const { props } = handle
    state.sync({ ...props, i18n: props.i18n ?? contextI18n() })
    const { rows } = state
    handle.queueTask(() => controller?.paint())
    return (
      <div class={cls('tree-view', props.class)} data-disabled={props.disabled ? 'true' : undefined} mix={props.mix}>
        <div
          class="tree-view-items"
          role="tree"
          aria-label={props['aria-label'] ?? props.label}
          aria-labelledby={props['aria-labelledby']}
          aria-describedby={props['aria-describedby']}
          aria-multiselectable={state.mode === 'multiple' || undefined}
          aria-disabled={props.disabled || undefined}
          hidden={!rows.length}
          mix={[bind]}
        >
          {rows.map(row => (
            <div
              key={row.key}
              {...row.attributes}
              class="tree-view-item"
              tabIndex={row.kind === 'loading' ? undefined : row.tabIndex}
              style={{ '--tree-view-level': String(row.level) }}
            >
              <span {...row.toggleAttributes} class="tree-view-toggle" />
              <span class="tree-view-content">
                {row.kind === 'item' && props.renderItem ? props.renderItem(row.item, row) : row.text}
                {row.kind === 'item' && !props.renderItem && row.item.description && <span class="tree-view-description">{row.item.description}</span>}
              </span>
            </div>
          ))}
        </div>
        <div class="tree-view-empty" hidden={rows.length > 0}>{state.emptyText}</div>
        <span class="tree-view-announcement" role="status">{state.announcement}</span>
      </div>
    )
  }
}
