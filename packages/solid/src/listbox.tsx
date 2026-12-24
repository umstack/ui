import { clickOnActivationKey } from '@umstack/core'
import type { CollectionOptions } from '@umstack/core'
import '@umstack/core/css/listbox'
import { createUniqueId, omit, Show, untrack } from 'solid-js'
import type { ParentProps } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { CollectionContext, useCollection, useCollectionItem } from './collection.js'
import { callHandler } from './events.js'

export interface ListboxProps extends ParentProps, CollectionOptions {
  label?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  class?: string
  ref?: (el: HTMLDivElement) => void
}

const LISTBOX_LOCAL_KEYS = [
  'children', 'class', 'ref', 'label', 'aria-label', 'aria-labelledby', 'aria-describedby',
  'selectionMode', 'selectedKeys', 'defaultSelectedKeys', 'disabledKeys', 'disabled',
  'disallowEmptySelection', 'orientation', 'loop', 'closeOnSelect',
  'onSelectionChange', 'onAction', 'onClose',
] as const

export function Listbox(props: ListboxProps) {
  const rest = omit(props, ...LISTBOX_LOCAL_KEYS)
  const { contextValue, setRoot, onClick, onKeyDown } = useCollection('listbox', () => ({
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
        class={props.class ? `listbox ${props.class}` : 'listbox'}
        role="listbox"
        data-collection="listbox"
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

export interface ListboxItemProps extends ParentProps {
  value?: string
  textValue?: string
  onAction?: (key: string) => void
  description?: JSX.Element
  startContent?: JSX.Element
  endContent?: JSX.Element
  selected?: boolean
  active?: boolean
  disabled?: boolean
  class?: string
  ref?: (el: HTMLDivElement) => void
  onClick?: JSX.EventHandlerUnion<HTMLDivElement, MouseEvent>
}

const LISTBOX_ITEM_LOCAL_KEYS = [
  'children', 'class', 'ref', 'value', 'textValue', 'onAction',
  'description', 'startContent', 'endContent',
  'selected', 'active', 'disabled', 'onClick',
] as const

export function ListboxItem(props: ListboxItemProps) {
  const rest = omit(props, ...LISTBOX_ITEM_LOCAL_KEYS)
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
      class={props.class ? `listbox-item ${props.class}` : 'listbox-item'}
      role="option"
      data-collection-item=""
      data-key={itemKey()}
      data-text-value={props.textValue}
      data-item-disabled={props.disabled ? '' : undefined}
      data-selected-prop={String(Boolean(props.selected))}
      aria-selected={ctx ? undefined : (props.selected ? 'true' : 'false')}
      aria-disabled={ctx ? undefined : (props.disabled ? 'true' : undefined)}
      data-selected={ctx ? undefined : (props.selected ? 'true' : undefined)}
      data-active={props.active ? 'true' : undefined}
      data-disabled={ctx ? undefined : (props.disabled ? 'true' : undefined)}
      tabindex={ctx ? -1 : (props.disabled ? -1 : 0)}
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
      <Show when={props.startContent}>
        {(content) => <span class="listbox-item-start">{content()}</span>}
      </Show>
      <span class="listbox-item-content">
        {props.children}
        <Show when={props.description}>
          {(content) => <span class="listbox-item-description">{content()}</span>}
        </Show>
      </span>
      <Show when={props.endContent}>
        {(content) => <span class="listbox-item-end">{content()}</span>}
      </Show>
    </div>
  )
}

export interface ListboxSectionProps extends ParentProps {
  title?: string
  'aria-label'?: string
  class?: string
}

const LISTBOX_SECTION_LOCAL_KEYS = [
  'children', 'class', 'title', 'aria-label',
] as const

export function ListboxSection(props: ListboxSectionProps) {
  const rest = omit(props, ...LISTBOX_SECTION_LOCAL_KEYS)

  return (
    <div
      class={props.class ? `listbox-section ${props.class}` : 'listbox-section'}
      role="group"
      aria-label={props['aria-label'] ?? props.title}
      {...rest}
    >
      <Show when={props.title}>
        {(title) => <div class="listbox-section-title">{title()}</div>}
      </Show>
      {props.children}
    </div>
  )
}
