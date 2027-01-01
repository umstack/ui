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
// The server build of React has no hooks, and a named import of one would fail there even for a plain path.
import * as React from 'react'
import type { ReactNode, Ref } from 'react'
import { useI18n } from './i18n.js'

export interface BreadcrumbsProps extends BreadcrumbsCollapseOptions {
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

type BreadcrumbsTrailProps = Omit<BreadcrumbsProps, Exclude<keyof BreadcrumbsCollapseOptions, 'i18n'>> & { listRef?: Ref<HTMLOListElement> }

function BreadcrumbsTrail({ 'aria-label': ariaLabel, size, radius, color, underline, disabled, className, children, ref, i18n: propI18n, listRef }: BreadcrumbsTrailProps) {
  const contextI18n = useI18n()
  const i18n = propI18n ?? contextI18n
  return (
    <nav ref={ref} aria-label={ariaLabel ?? i18n.t('breadcrumbs.label', 'Breadcrumb')}>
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

function CollapsingBreadcrumbs({
  maxItems,
  itemsBeforeCollapse,
  itemsAfterCollapse,
  expandLabel,
  collapsedMenuLabel,
  i18n,
  ...trail
}: BreadcrumbsProps) {
  const contextI18n = useI18n()
  const resolvedI18n = i18n ?? contextI18n
  const listRef = React.useRef<HTMLOListElement>(null)
  const controllerRef = React.useRef<BreadcrumbsCollapseController>(null)
  const { disabled, children } = trail

  React.useEffect(() => {
    const options = { maxItems, itemsBeforeCollapse, itemsAfterCollapse, expandLabel, collapsedMenuLabel, i18n: resolvedI18n }
    if (controllerRef.current) {
      controllerRef.current.update(options)
    } else {
      controllerRef.current = new BreadcrumbsCollapseController(listRef.current!, options)
      controllerRef.current.connect()
    }
  }, [maxItems, itemsBeforeCollapse, itemsAfterCollapse, expandLabel, collapsedMenuLabel, resolvedI18n, disabled, children])

  React.useEffect(() => () => {
    controllerRef.current?.disconnect()
    controllerRef.current = null
  }, [])

  return <BreadcrumbsTrail {...trail} i18n={i18n} listRef={listRef} />
}

/** Without `maxItems` this has no state, so a Server Component can render it. */
export function Breadcrumbs(props: BreadcrumbsProps) {
  return props.maxItems === undefined ? <BreadcrumbsTrail {...props} /> : <CollapsingBreadcrumbs {...props} />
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
