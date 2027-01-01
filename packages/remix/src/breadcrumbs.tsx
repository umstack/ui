import { ref } from '@remix-run/component'
import type { Handle, RemixNode } from '@remix-run/component'
import { BreadcrumbsCollapseController, cls } from '@umstack/core'
import type { BreadcrumbsCollapseOptions, BreadcrumbUnderline, SemanticColor, Size, Radius } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/breadcrumbs'

export interface BreadcrumbsSetup {
  size?: Size
  radius?: Radius
  color?: SemanticColor | 'foreground'
  underline?: BreadcrumbUnderline
}

export interface BreadcrumbsProps extends BreadcrumbsCollapseOptions {
  /** Name of the navigation for screen readers. Set it when a page has more than one path. Default: "Breadcrumb". */
  'aria-label'?: string
  disabled?: boolean
  class?: string
  children?: RemixNode
}

export function Breadcrumbs(handle: Handle<BreadcrumbsProps & { setup?: BreadcrumbsSetup }>) {
  const contextI18n = useI18n(handle)
  const i18n = () => handle.props.i18n ?? contextI18n()
  const setup = handle.props.setup ?? {}
  const { size, radius, color, underline } = setup
  let listNode: HTMLOListElement | undefined
  let controller: BreadcrumbsCollapseController | undefined

  const syncCollapse = () => {
    if (!listNode) return
    const { maxItems, itemsBeforeCollapse, itemsAfterCollapse, expandLabel, collapsedMenuLabel } = handle.props
    if (maxItems === undefined) {
      controller?.disconnect()
      controller = undefined
      return
    }
    const options: BreadcrumbsCollapseOptions = {
      maxItems,
      itemsBeforeCollapse,
      itemsAfterCollapse,
      expandLabel,
      collapsedMenuLabel,
      i18n: i18n(),
    }
    if (!controller) {
      controller = new BreadcrumbsCollapseController(listNode, options)
      controller.connect()
    } else {
      controller.update(options)
    }
  }

  const bindList = ref((node: HTMLOListElement, signal) => {
    listNode = node
    syncCollapse()
    signal.addEventListener('abort', () => {
      controller?.disconnect()
      controller = undefined
      listNode = undefined
    }, { once: true })
  })

  return () => {
    const { 'aria-label': ariaLabel, disabled, class: className, children } = handle.props
    handle.queueTask(syncCollapse)
    return (
      <nav aria-label={ariaLabel ?? i18n().t('breadcrumbs.label', 'Breadcrumb')}>
        <ol
          class={cls('breadcrumbs', className)}
          data-size={size}
          data-radius={radius}
          data-color={color}
          data-underline={underline}
          data-disabled={disabled ? 'true' : undefined}
          mix={bindList}
        >
          {children}
        </ol>
      </nav>
    )
  }
}

export interface BreadcrumbItemSetup {}

export interface BreadcrumbItemProps {
  href?: string
  isCurrent?: boolean
  startContent?: RemixNode
  endContent?: RemixNode
  separator?: RemixNode
  class?: string
  children?: RemixNode
}

export function BreadcrumbItem(handle: Handle<BreadcrumbItemProps & { setup?: BreadcrumbItemSetup }>) {
  return () => {
    const {
    href,
    isCurrent,
    startContent,
    endContent,
    separator,
    class: className,
    children,
  } = handle.props
    return (
    <li
      class={cls('breadcrumb-item', className)}
      {...(isCurrent ? { 'data-current': '', 'aria-current': 'page' as const } : {})}
    >
      {startContent}
      {href && !isCurrent ? (
        <a class="breadcrumb-link" href={href}>
          {children}
        </a>
      ) : (
        <span>{children}</span>
      )}
      {endContent}
      {!isCurrent && (
        <span class="breadcrumb-separator" aria-hidden="true">
          {separator ?? (
            <svg class="um-mirror-rtl"
              viewBox="0 0 24 24"
              width="1em"
              height="1em"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <polyline points="9 6 15 12 9 18" />
            </svg>
          )}
        </span>
      )}
    </li>
  )
  }
}
