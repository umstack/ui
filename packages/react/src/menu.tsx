import '@umstack/core/css/menu'
import { clickOnActivationKey, cls } from '@umstack/core'
import type { CollectionOptions } from '@umstack/core'
import { useId, type ReactNode, type Ref, type MouseEventHandler } from 'react'
import { CollectionContext, useCollection, useCollectionItem } from './collection.js'

export interface MenuProps extends CollectionOptions {
  label?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

export function Menu({
  label,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  selectionMode,
  selectedKeys,
  defaultSelectedKeys,
  disabledKeys,
  disabled,
  disallowEmptySelection,
  orientation,
  loop,
  closeOnSelect,
  onSelectionChange,
  onAction,
  onClose,
  className,
  children,
  ref,
}: MenuProps) {
  const { contextValue, rootProps } = useCollection(
    'menu',
    {
      selectionMode,
      selectedKeys,
      defaultSelectedKeys,
      disabledKeys,
      disabled,
      disallowEmptySelection,
      orientation,
      loop,
      closeOnSelect,
      onSelectionChange,
      onAction,
      onClose,
    },
    children,
    ref,
  )

  return (
    <CollectionContext value={contextValue}>
      <div
        {...rootProps}
        aria-label={ariaLabel ?? label}
        aria-labelledby={ariaLabelledby}
        aria-describedby={ariaDescribedby}
        className={cls('menu', className)}
        role="menu"
      >
        {children}
      </div>
    </CollectionContext>
  )
}

export interface MenuItemProps {
  value?: string
  textValue?: string
  onAction?: (key: string) => void
  icon?: ReactNode
  shortcut?: string
  description?: ReactNode
  active?: boolean
  selected?: boolean
  disabled?: boolean
  danger?: boolean
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
  onClick?: MouseEventHandler<HTMLDivElement>
}

export function MenuItem({
  value,
  textValue,
  onAction,
  icon,
  shortcut,
  description,
  active,
  selected,
  disabled,
  danger,
  className,
  children,
  ref,
  onClick,
}: MenuItemProps) {
  const fallbackKey = useId()
  const itemKey = value ?? fallbackKey
  const { ctx, setItemRef } = useCollectionItem(ref, onAction, Boolean(onClick))

  const handleClick: MouseEventHandler<HTMLDivElement> | undefined =
    disabled || !onClick
      ? undefined
      : ctx
        ? (event) => {
            if (ctx.isDisabled(itemKey)) return
            onClick(event)
          }
        : onClick

  return (
    <div
      ref={setItemRef}
      className={cls('menu-item', className)}
      role="menuitem"
      data-collection-item=""
      data-key={itemKey}
      data-text-value={textValue}
      data-item-disabled={disabled ? '' : undefined}
      data-selected-prop={String(Boolean(selected))}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : 0}
      data-active={active ? 'true' : undefined}
      data-selected={selected ? 'true' : undefined}
      data-disabled={disabled ? 'true' : undefined}
      data-danger={danger ? 'true' : undefined}
      onClick={handleClick}
      onKeyDown={ctx || disabled ? undefined : clickOnActivationKey}
    >
      {icon && <span className="menu-item-icon" aria-hidden="true">{icon}</span>}
      <span className="menu-item-content">
        {children}
        {description && <span className="menu-item-description">{description}</span>}
      </span>
      {shortcut && <span className="menu-item-shortcut">{shortcut}</span>}
    </div>
  )
}

export interface MenuSectionProps {
  title?: string
  'aria-label'?: string
  className?: string
  children?: ReactNode
}

export function MenuSection({
  title,
  'aria-label': ariaLabel,
  className,
  children,
}: MenuSectionProps) {
  const titleId = useId()
  return (
    <div
      className={cls('menu-section', className)}
      role="group"
      aria-label={title ? undefined : ariaLabel}
      aria-labelledby={title ? titleId : undefined}
    >
      {title && <div id={titleId} className="menu-section-title">{title}</div>}
      {children}
    </div>
  )
}

export function MenuDivider() {
  return <hr className="menu-divider" />
}
