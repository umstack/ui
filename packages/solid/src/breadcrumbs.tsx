import '@umstack/core/css/breadcrumbs'
import { BreadcrumbsCollapseController, cls } from '@umstack/core'
import type { BreadcrumbsCollapseOptions, BreadcrumbUnderline, SemanticColor, Size, Radius } from '@umstack/core'
import { createEffect, omit, onSettled, type ParentProps } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { useI18n } from './i18n.js'

export interface BreadcrumbsProps extends BreadcrumbsCollapseOptions, ParentProps {
  /** Name of the navigation for screen readers. Set it when a page has more than one path. Default: "Breadcrumb". */
  'aria-label'?: string
  size?: Size
  radius?: Radius
  color?: SemanticColor | 'foreground'
  underline?: BreadcrumbUnderline
  disabled?: boolean
  class?: string
}

export function Breadcrumbs(props: BreadcrumbsProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const others = omit(
    props,
    'aria-label', 'size', 'radius', 'color', 'underline', 'disabled', 'class', 'children',
    'maxItems', 'itemsBeforeCollapse', 'itemsAfterCollapse', 'expandLabel', 'collapsedMenuLabel', 'i18n',
  )
  let listEl: HTMLOListElement | undefined
  let controller: BreadcrumbsCollapseController | undefined

  const readOptions = (): BreadcrumbsCollapseOptions => ({
    maxItems: props.maxItems,
    itemsBeforeCollapse: props.itemsBeforeCollapse,
    itemsAfterCollapse: props.itemsAfterCollapse,
    expandLabel: props.expandLabel,
    collapsedMenuLabel: props.collapsedMenuLabel,
    i18n: i18n(),
  })

  const syncCollapse = (options: BreadcrumbsCollapseOptions) => {
    if (!listEl) return
    if (options.maxItems === undefined) {
      controller?.disconnect()
      controller = undefined
      return
    }
    if (!controller) {
      controller = new BreadcrumbsCollapseController(listEl, options)
      controller.connect()
    } else {
      controller.update(options)
    }
  }

  onSettled(() => {
    return () => {
      controller?.disconnect()
      controller = undefined
    }
  })

  createEffect(
    () => {
      props.disabled
      return readOptions()
    },
    options => syncCollapse(options),
  )

  return (
    <nav aria-label={props['aria-label'] ?? i18n().t('breadcrumbs.label', 'Breadcrumb')}>
      <ol
        ref={el => { listEl = el }}
        class={cls('breadcrumbs', props.class)}
        data-size={props.size}
        data-radius={props.radius}
        data-color={props.color}
        data-underline={props.underline}
        data-disabled={props.disabled ? 'true' : undefined}
        {...others}
      >
        {props.children}
      </ol>
    </nav>
  )
}

export interface BreadcrumbItemProps extends ParentProps {
  href?: string
  isCurrent?: boolean
  disabled?: boolean
  separator?: JSX.Element
  startContent?: JSX.Element
  endContent?: JSX.Element
  class?: string
}

export function BreadcrumbItem(props: BreadcrumbItemProps) {
  const others = omit(props,
    'href', 'isCurrent', 'disabled', 'separator', 'startContent',
    'endContent', 'class', 'children'
  )

  return (
    <li
      class={cls('breadcrumb-item', props.class)}
      data-current={props.isCurrent ? '' : undefined}
      aria-current={props.isCurrent ? 'page' : undefined}
      {...others}
    >
      {props.startContent}
      {props.href && !props.isCurrent ? (
        <a class="breadcrumb-link" href={props.href}>
          {props.children}
        </a>
      ) : (
        <span>{props.children}</span>
      )}
      {props.endContent}
      {!props.isCurrent && (
        <span class="breadcrumb-separator" aria-hidden="true">
          {props.separator ?? (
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
