import { clickOnActivationKey } from '@umstack/core'
import type { CollectionOptions } from '@umstack/core'
import '@umstack/core/css/menu'
import { createUniqueId, omit, Show, untrack } from 'solid-js'
import type { ParentProps } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { CollectionContext, useCollection, useCollectionItem } from './collection.js'
import { callHandler } from './events.js'

export interface MenuProps extends ParentProps, CollectionOptions {
  label?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  class?: string
  ref?: (el: HTMLDivElement) => void
}

const MENU_LOCAL_KEYS = [
  'children', 'class', 'ref', 'label', 'aria-label', 'aria-labelledby', 'aria-describedby',
  'selectionMode', 'selectedKeys', 'defaultSelectedKeys', 'disabledKeys', 'disabled',
  'disallowEmptySelection', 'orientation', 'loop', 'closeOnSelect',
  'onSelectionChange', 'onAction', 'onClose',
] as const

export function Menu(props: MenuProps) {
  const rest = omit(props, ...MENU_LOCAL_KEYS)
  const { contextValue, setRoot, onClick, onKeyDown } = useCollection('menu', () => ({
    selectionMode: props.selectionMode,
    selectedKeys: props.selectedKeys,
    defaultSelectedKeys: props.defaultSelectedKeys,
    disabledKeys: props.disabledKeys,
    disabled: props.disabled,
    disallowEmptySelection: props.disallowEmptySelection,
    orientation: props.orientation,
    loop: props.loop,
    closeOnSelect: props.closeOnSelect,
    onSelectionChange: props.onSelectionChange,
    onAction: props.onAction,
    onClose: props.onClose,
  }))

  return (
    <CollectionContext value={contextValue}>
      <div
        ref={(node) => {
          setRoot(node)
          untrack(() => props.ref?.(node))
        }}
        class={props.class ? `menu ${props.class}` : 'menu'}
        role="menu"
        data-collection="menu"
        aria-label={props['aria-label'] ?? props.label}
        aria-labelledby={props['aria-labelledby']}
        aria-describedby={props['aria-describedby']}
        onClick={onClick}
        onKeyDown={onKeyDown}
        {...rest}
      >
        {props.children}
      </div>
    </CollectionContext>
  )
}

export interface MenuItemProps extends ParentProps {
  value?: string
  textValue?: string
  onAction?: (key: string) => void
  icon?: JSX.Element
  shortcut?: string
  description?: JSX.Element
  active?: boolean
  selected?: boolean
  disabled?: boolean
  danger?: boolean
  class?: string
  ref?: (el: HTMLDivElement) => void
  onClick?: JSX.EventHandlerUnion<HTMLDivElement, MouseEvent>
}

const MENU_ITEM_LOCAL_KEYS = [
  'children', 'class', 'ref', 'value', 'textValue', 'onAction',
  'icon', 'shortcut', 'description',
  'active', 'selected', 'disabled', 'danger', 'onClick',
] as const

export function MenuItem(props: MenuItemProps) {
  const rest = omit(props, ...MENU_ITEM_LOCAL_KEYS)
  const fallbackKey = createUniqueId()
  const itemKey = () => props.value ?? fallbackKey
  const { ctx, setItem } = useCollectionItem({
    key: itemKey,
    disabled: () => props.disabled,
    selected: () => props.selected,
    textValue: () => props.textValue,
    onAction: () => props.onAction,
    hasOnClick: () => Boolean(props.onClick),
  })

  return (
    <div
      ref={(node) => {
        setItem(node)
        untrack(() => props.ref?.(node))
      }}
      class={props.class ? `menu-item ${props.class}` : 'menu-item'}
      role="menuitem"
      data-collection-item=""
      data-key={itemKey()}
      data-text-value={props.textValue}
      data-item-disabled={props.disabled ? '' : undefined}
      data-selected-prop={String(Boolean(props.selected))}
      aria-disabled={ctx ? undefined : (props.disabled ? 'true' : undefined)}
      tabindex={ctx ? -1 : (props.disabled ? -1 : 0)}
      data-active={props.active ? 'true' : undefined}
      data-selected={ctx ? undefined : (props.selected ? 'true' : undefined)}
      data-disabled={ctx ? undefined : (props.disabled ? 'true' : undefined)}
      data-danger={props.danger ? 'true' : undefined}
      onClick={(event) => {
        if (props.disabled || ctx?.isDisabled(itemKey())) {
          event.preventDefault()
          return
        }
        callHandler(props.onClick, event)
      }}
      onKeyDown={ctx ? undefined : (event) => { if (!props.disabled) clickOnActivationKey(event) }}
      {...rest}
    >
      <Show when={props.icon}>
        {(icon) => <span class="menu-item-icon" aria-hidden="true">{icon()}</span>}
      </Show>
      <span class="menu-item-content">
        {props.children}
        <Show when={props.description}>
          {(content) => <span class="menu-item-description">{content()}</span>}
        </Show>
      </span>
      <Show when={props.shortcut}>
        {(shortcut) => <span class="menu-item-shortcut">{shortcut()}</span>}
      </Show>
    </div>
  )
}

export interface MenuSectionProps extends ParentProps {
  title?: string
  'aria-label'?: string
  class?: string
}

const MENU_SECTION_LOCAL_KEYS = [
  'children', 'class', 'title', 'aria-label',
] as const

export function MenuSection(props: MenuSectionProps) {
  const rest = omit(props, ...MENU_SECTION_LOCAL_KEYS)

  return (
    <div
      class={props.class ? `menu-section ${props.class}` : 'menu-section'}
      role="group"
      aria-label={props['aria-label'] ?? props.title}
      {...rest}
    >
      <Show when={props.title}>
        {(title) => <div class="menu-section-title">{title()}</div>}
      </Show>
      {props.children}
    </div>
  )
}

export function MenuDivider() {
  return <hr class="menu-divider" />
}
