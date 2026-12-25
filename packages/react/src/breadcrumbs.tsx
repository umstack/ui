import '@umstack/core/css/breadcrumbs'
import { cls } from './cls.js'
import type { BreadcrumbUnderline, SemanticColor, Size, Radius } from '@umstack/core'
import type { ReactNode, Ref } from 'react'
import { useI18n } from './i18n.js'

export interface BreadcrumbsProps {
  'aria-label'?: string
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
  'aria-label': ariaLabel,
  size,
  radius,
  color,
  underline,
  disabled,
  className,
  children,
  ref,
}: BreadcrumbsProps) {
  const i18n = useI18n()
  return (
    <nav ref={ref} aria-label={ariaLabel ?? i18n.t('breadcrumbs.label', 'Breadcrumb')}>
      <ol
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
