import '@umstack/core/css/breadcrumbs'
import { cls } from './cls.js'
import {
  BreadcrumbsCollapseController,
  type BreadcrumbsCollapseOptions,
  type BreadcrumbUnderline,
  type SemanticColor,
  type Size,
  type Radius,
} from '@umstack/core'
import { useEffect, useRef, type ReactNode, type Ref } from 'react'

export interface BreadcrumbsProps extends BreadcrumbsCollapseOptions {
  size?: Size
  radius?: Radius
  color?: SemanticColor | 'foreground'
  underline?: BreadcrumbUnderline
  disabled?: boolean
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

export function Breadcrumbs({
  size,
  radius,
  color,
  underline,
  disabled,
  maxItems,
  itemsBeforeCollapse,
  itemsAfterCollapse,
  expandLabel,
  collapsedMenuLabel,
  className,
  children,
  ref,
}: BreadcrumbsProps) {
  const listRef = useRef<HTMLOListElement>(null)
  const controllerRef = useRef<BreadcrumbsCollapseController | null>(null)

  useEffect(() => {
    const list = listRef.current
    if (!list) return
    if (maxItems === undefined) {
      controllerRef.current?.disconnect()
      controllerRef.current = null
      return
    }
    const options: BreadcrumbsCollapseOptions = {
      maxItems,
      itemsBeforeCollapse,
      itemsAfterCollapse,
      expandLabel,
      collapsedMenuLabel,
    }
    if (!controllerRef.current) {
      controllerRef.current = new BreadcrumbsCollapseController(list, options)
      controllerRef.current.connect()
    } else {
      controllerRef.current.update(options)
    }
  }, [maxItems, itemsBeforeCollapse, itemsAfterCollapse, expandLabel, collapsedMenuLabel, disabled, children])

  useEffect(() => () => {
    controllerRef.current?.disconnect()
    controllerRef.current = null
  }, [])

  return (
    <nav ref={ref} aria-label="Breadcrumb">
      <ol
        ref={listRef}
        className={cls('breadcrumbs', className)}
        data-size={size}
        data-radius={radius}
        data-color={color}
        data-underline={underline}
        data-disabled={disabled ? 'true' : undefined}
      >
        {children}
      </ol>
    </nav>
  )
}

export interface BreadcrumbItemProps {
  href?: string
  isCurrent?: boolean
  disabled?: boolean
  separator?: ReactNode
  startContent?: ReactNode
  endContent?: ReactNode
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLLIElement>
}

export function BreadcrumbItem({
  href,
  isCurrent,
  separator,
  startContent,
  endContent,
  className,
  children,
  ref,
}: BreadcrumbItemProps) {
  return (
    <li
      ref={ref}
      className={cls('breadcrumb-item', className)}
      {...(isCurrent ? { 'data-current': '', 'aria-current': 'page' as const } : {})}
    >
      {startContent}
      {href && !isCurrent ? (
        <a className="breadcrumb-link" href={href}>
          {children}
        </a>
      ) : (
        <span>{children}</span>
      )}
      {endContent}
      {!isCurrent && (
        <span className="breadcrumb-separator" aria-hidden="true">
          {separator ?? (
            <svg className="um-mirror-rtl"
              viewBox="0 0 24 24"
              width="1em"
              height="1em"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <polyline points="9 6 15 12 9 18" />
            </svg>
          )}
        </span>
      )}
    </li>
  )
}
