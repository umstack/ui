import '@umstack/core/css/tree-view'
import { cls, TreeController, TreeState } from '@umstack/core'
import type { TreeItem, TreeOptions, TreeRow } from '@umstack/core'
import { useEffect, useLayoutEffect, useReducer, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode, type Ref } from 'react'
import { useI18n } from './i18n.js'

export type { TreeItem, TreeRow }

export interface TreeViewProps extends TreeOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  label?: string
  /** Replaces the label and description. Keep it free of controls: a tree item has no inner tab stops. */
  renderItem?: (item: TreeItem, row: TreeRow) => ReactNode
  ref?: Ref<HTMLDivElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function TreeView(props: TreeViewProps) {
  const {
    items, expandedKeys, defaultExpandedKeys, selectionMode, selectedKeys, defaultSelectedKeys, disabledKeys, disabled,
    disallowEmptySelection, loadChildren, loadingContent, loadedContent, errorContent, emptyContent, i18n: propsI18n,
    onExpandedChange, onSelectionChange, onAction,
    label, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, 'aria-describedby': ariaDescribedby,
    renderItem, className, ref, ...rest
  } = props
  const contextI18n = useI18n()
  const resolvedI18n = propsI18n ?? contextI18n
  const options: TreeOptions = {
    items, expandedKeys, defaultExpandedKeys, selectionMode, selectedKeys, defaultSelectedKeys, disabledKeys, disabled,
    disallowEmptySelection, loadChildren, loadingContent, loadedContent, errorContent, emptyContent, i18n: resolvedI18n,
    onExpandedChange, onSelectionChange, onAction,
  }
  const [state] = useState(() => new TreeState(options))
  const [, rerender] = useReducer((count: number) => count + 1, 0)
  const treeRef = useRef<HTMLDivElement>(null)
  const controllerRef = useRef<TreeController | null>(null)
  const committedProps = useRef(props)
  const committedI18n = useRef(resolvedI18n)
  // React may discard this render, so new props reach the live state only after the commit.
  // Moving focus renders again with the same props object and does not index the items again.
  const view = committedProps.current === props && committedI18n.current === resolvedI18n ? state : state.fork(options)

  useIsomorphicLayoutEffect(() => {
    const abort = new AbortController()
    const controller = new TreeController(state, treeRef.current!, rerender)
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

  const { rows } = view
  return (
    <div {...rest} ref={ref} className={cls('tree-view', className)} data-disabled={disabled ? 'true' : undefined}>
      <div
        ref={treeRef}
        className="tree-view-items"
        role="tree"
        aria-label={ariaLabel ?? label}
        aria-labelledby={ariaLabelledby}
        aria-describedby={ariaDescribedby}
        aria-multiselectable={selectionMode === 'multiple' || undefined}
        aria-disabled={disabled || undefined}
        hidden={!rows.length}
      >
        {rows.map(row => (
          <div
            key={row.key}
            {...row.attributes}
            className="tree-view-item"
            tabIndex={row.kind === 'loading' ? undefined : row.tabIndex}
            style={{ '--tree-view-level': row.level } as CSSProperties}
          >
            <span {...row.toggleAttributes} className="tree-view-toggle" />
            <span className="tree-view-content">
              {row.kind === 'item' && renderItem ? renderItem(row.item, row) : (
                <>
                  {row.text}
                  {row.kind === 'item' && row.item.description && <span className="tree-view-description">{row.item.description}</span>}
                </>
              )}
            </span>
          </div>
        ))}
      </div>
      <div className="tree-view-empty" hidden={rows.length > 0}>{view.emptyText}</div>
      <span className="tree-view-announcement" role="status">{view.announcement}</span>
    </div>
  )
}
