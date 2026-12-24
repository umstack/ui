import '@umstack/core/css/listbox'
import { clickOnActivationKey, cls } from '@umstack/core'
import type { CollectionOptions } from '@umstack/core'
import { useId, type ReactNode, type Ref, type MouseEventHandler } from 'react'
import { CollectionContext, useCollection, useCollectionItem } from './collection.js'

export interface ListboxProps extends CollectionOptions {
  label?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

export function Listbox({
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
}: ListboxProps) {
  const { contextValue, rootProps } = useCollection(
    'listbox',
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
        className={cls('listbox', className)}
        role="listbox"
        aria-multiselectable={selectionMode === 'multiple' || undefined}
      >
        {children}
      </div>
    </CollectionContext>
  )
}

export interface ListboxItemProps {
  value?: string
  textValue?: string
  onAction?: (key: string) => void
  description?: ReactNode
  startContent?: ReactNode
  endContent?: ReactNode
  selected?: boolean
  active?: boolean
  disabled?: boolean
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
  onClick?: MouseEventHandler<HTMLDivElement>
}

export function ListboxItem({
  value,
  textValue,
  onAction,
  description,
  startContent,
  endContent,
  selected,
  active,
  disabled,
  className,
  children,
  ref,
  onClick,
}: ListboxItemProps) {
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
      className={cls('listbox-item', className)}
      role="option"
      data-collection-item=""
      data-key={itemKey}
      data-text-value={textValue}
      data-item-disabled={disabled ? '' : undefined}
      data-selected-prop={String(Boolean(selected))}
      aria-selected={selected || undefined}
      aria-disabled={disabled || undefined}
      data-selected={selected ? 'true' : undefined}
      data-active={active ? 'true' : undefined}
      data-disabled={disabled ? 'true' : undefined}
      tabIndex={disabled ? -1 : 0}
      onClick={handleClick}
      onKeyDown={ctx || disabled ? undefined : clickOnActivationKey}
    >
      {startContent && <span className="listbox-item-start">{startContent}</span>}
      <span className="listbox-item-content">
        {children}
        {description && <span className="listbox-item-description">{description}</span>}
      </span>
      {endContent && <span className="listbox-item-end">{endContent}</span>}
    </div>
  )
}

export interface ListboxSectionProps {
  title?: string
  'aria-label'?: string
  className?: string
  children?: ReactNode
}

export function ListboxSection({
  title,
  'aria-label': ariaLabel,
  className,
  children,
}: ListboxSectionProps) {
  const titleId = useId()
  return (
    <div
      className={cls('listbox-section', className)}
      role="group"
      aria-label={title ? undefined : ariaLabel}
      aria-labelledby={title ? titleId : undefined}
    >
      {title && <div id={titleId} className="listbox-section-title">{title}</div>}
      {children}
    </div>
  )
}
