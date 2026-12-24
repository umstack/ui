import '@umstack/core/css/table'
import type { TableLayout } from '@umstack/core'
import { type CSSProperties, type ReactNode, type Ref } from 'react'

function hasRenderableChildren(node: ReactNode): boolean {
  if (node == null || typeof node === 'boolean') return false
  if (Array.isArray(node)) return node.some(hasRenderableChildren)
  return true
}

const SORT_BUTTON_STYLE: CSSProperties = {
  appearance: 'none',
  background: 'transparent',
  border: 0,
  padding: 0,
  margin: 0,
  font: 'inherit',
  color: 'inherit',
  letterSpacing: 'inherit',
  textTransform: 'inherit',
  textAlign: 'inherit',
  cursor: 'inherit',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0.25rem',
  width: '100%',
}

export interface TableProps {
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  striped?: boolean
  compact?: boolean
  stickyHeader?: boolean
  layout?: TableLayout
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

export function Table({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  striped,
  compact,
  stickyHeader,
  layout,
  className,
  children,
  ref,
}: TableProps) {
  return (
    <div
      ref={ref}
      className={className ? `table-root ${className}` : 'table-root'}
      data-striped={striped ? 'true' : undefined}
      data-compact={compact ? 'true' : undefined}
      data-sticky-header={stickyHeader ? 'true' : undefined}
    >
      <div className="table-wrapper">
        <table
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
          aria-describedby={ariaDescribedby}
          className="table" data-layout={layout}>
          {children}
        </table>
      </div>
    </div>
  )
}

export interface TableHeaderProps {
  className?: string
  children?: ReactNode
}

export function TableHeader({ className, children }: TableHeaderProps) {
  return <thead className={className ? `table-header ${className}` : 'table-header'}>{children}</thead>
}

export interface TableColumnProps {
  pinned?: 'left' | 'right'
  sortable?: boolean
  sortDirection?: 'asc' | 'desc'
  onSort?: (direction: 'asc' | 'desc') => void
  width?: string | number
  colSpan?: number
  className?: string
  children?: ReactNode
}

export function TableColumn({
  pinned,
  sortable,
  sortDirection,
  onSort,
  width,
  colSpan,
  className,
  children,
}: TableColumnProps) {
  const style = width !== undefined
    ? { width: typeof width === 'number' ? `${width}px` : width }
    : undefined
  const ariaSort = sortDirection === 'asc'
    ? 'ascending'
    : sortDirection === 'desc'
      ? 'descending'
      : sortable
        ? 'none'
        : undefined

  return (
    <th
      className={className ? `table-column-header ${className}` : 'table-column-header'}
      scope="col"
      colSpan={colSpan}
      style={style}
      data-pinned={pinned}
      data-sortable={sortable ? '' : undefined}
      data-sort-direction={sortDirection}
      aria-sort={ariaSort}
    >
      {sortable ? (
        <button
          type="button"
          className="table-sort-button"
          style={SORT_BUTTON_STYLE}
          onClick={onSort ? () => onSort(sortDirection === 'asc' ? 'desc' : 'asc') : undefined}
        >
          {children}
        </button>
      ) : (
        children
      )}
    </th>
  )
}

export interface TableBodyProps {
  emptyContent?: ReactNode
  colSpan?: number
  className?: string
  children?: ReactNode
}

export function TableBody({ emptyContent, colSpan = 1, className, children }: TableBodyProps) {
  // Mapped rows arrive as an array, and an empty array is truthy.
  const hasRows = hasRenderableChildren(children)
  return (
    <tbody className={className ? `table-body ${className}` : 'table-body'}>
      {hasRows ? (
        children
      ) : emptyContent ? (
        <tr className="table-row table-empty-row">
          <td className="table-cell table-empty" colSpan={colSpan}>
            {emptyContent}
          </td>
        </tr>
      ) : null}
    </tbody>
  )
}

export interface TableRowProps {
  selected?: boolean
  disabled?: boolean
  className?: string
  children?: ReactNode
}

export function TableRow({ selected, disabled, className, children }: TableRowProps) {
  return (
    <tr
      className={className ? `table-row ${className}` : 'table-row'}
      data-selected={selected ? 'true' : undefined}
      data-disabled={disabled ? 'true' : undefined}
    >
      {children}
    </tr>
  )
}

export interface TableCellProps {
  pinned?: 'left' | 'right'
  colSpan?: number
  className?: string
  children?: ReactNode
}

export function TableCell({ pinned, colSpan, className, children }: TableCellProps) {
  return (
    <td
      className={className ? `table-cell ${className}` : 'table-cell'}
      colSpan={colSpan}
      data-pinned={pinned}
    >
      {children}
    </td>
  )
}

export interface TableFooterProps {
  className?: string
  children?: ReactNode
}

export function TableFooter({ className, children }: TableFooterProps) {
  return <div className={className ? `table-footer ${className}` : 'table-footer'}>{children}</div>
}
