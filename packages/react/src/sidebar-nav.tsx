import { useEffect, useRef, useState, type DetailsHTMLAttributes, type HTMLAttributes, type ReactNode, type Ref, type ToggleEvent } from 'react'
import { cls } from './cls.js'
import { sidebarNavToggleLabel, syncSidebarNavTitles, type SidebarNavGroupOptions, type SidebarNavOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/sidebar-nav'

export interface SidebarNavProps extends SidebarNavOptions, HTMLAttributes<HTMLElement> {
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

export function SidebarNav({
  label,
  collapsed,
  defaultCollapsed,
  collapsible,
  collapseLabel,
  expandLabel,
  onCollapsedChange,
  className,
  children,
  ref,
  'aria-label': ariaLabel,
  ...rest
}: SidebarNavProps) {
  const i18n = useI18n()
  const isControlled = collapsed !== undefined
  const [internalCollapsed, setInternalCollapsed] = useState(Boolean(defaultCollapsed))
  const resolvedCollapsed = isControlled ? collapsed : internalCollapsed
  const navRef = useRef<HTMLElement>(null)
  const mergedRef = useMergedRef(navRef, ref)

  useEffect(() => {
    syncSidebarNavTitles(navRef.current, resolvedCollapsed)
  }, [resolvedCollapsed, children])

  const handleToggle = () => {
    const next = !resolvedCollapsed
    if (!isControlled) setInternalCollapsed(next)
    onCollapsedChange?.(next)
  }

  return (
    <nav
      ref={mergedRef}
      {...rest}
      className={cls('sidebar-nav', className)}
      aria-label={ariaLabel ?? label}
      data-collapsible={collapsible ? 'true' : undefined}
      data-collapsed={resolvedCollapsed ? 'true' : undefined}
    >
      {collapsible && (
        <button
          type="button"
          className="sidebar-nav-toggle"
          aria-expanded={!resolvedCollapsed}
          aria-label={sidebarNavToggleLabel(resolvedCollapsed, { collapseLabel, expandLabel }, i18n)}
          onClick={handleToggle}
        >
          <svg className="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
      )}
      {children}
    </nav>
  )
}

export interface SidebarNavGroupProps
  extends Omit<SidebarNavGroupOptions, 'title'>,
    Omit<DetailsHTMLAttributes<HTMLDetailsElement>, 'title' | 'open'> {
  title: ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children?: ReactNode
  ref?: Ref<HTMLDetailsElement>
}

export function SidebarNavGroup({
  title,
  defaultOpen,
  open,
  onOpenChange,
  onToggle,
  className,
  children,
  ref,
  ...rest
}: SidebarNavGroupProps) {
  const isControlled = open !== undefined
  const [internalOpen, setInternalOpen] = useState(Boolean(defaultOpen))
  const resolvedOpen = isControlled ? open : internalOpen

  const handleToggle = (event: ToggleEvent<HTMLDetailsElement>) => {
    onToggle?.(event)
    const next = event.currentTarget.open
    if (!isControlled) setInternalOpen(next)
    onOpenChange?.(next)
  }

  return (
    <details
      ref={ref}
      {...rest}
      className={cls('sidebar-nav-group', className)}
      open={resolvedOpen}
      onToggle={handleToggle}
    >
      <summary className="sidebar-nav-title">{title}</summary>
      <div className="sidebar-nav-items">{children}</div>
    </details>
  )
}
