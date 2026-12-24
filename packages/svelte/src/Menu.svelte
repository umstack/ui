<script lang="ts">
  import '@umstack/core/css/menu'
  import type { Orientation, SelectionMode } from '@umstack/core/types'
  import { untrack, type Snippet } from 'svelte'
  import { createCollection, sameKeyList } from './collection.svelte.js'

  interface Props {
    label?: string
    'aria-label'?: string
    'aria-labelledby'?: string
    'aria-describedby'?: string
    selectionMode?: SelectionMode | 'none'
    selectedKeys?: string[]
    defaultSelectedKeys?: Iterable<string>
    disabledKeys?: Iterable<string>
    disabled?: boolean
    disallowEmptySelection?: boolean
    orientation?: Orientation
    loop?: boolean
    closeOnSelect?: boolean
    onSelectionChange?: (keys: string[]) => void
    onAction?: (key: string) => void
    onClose?: (reason: 'select' | 'escape' | 'tab') => void
    children?: Snippet
  }

  let {
    label,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    selectionMode,
    selectedKeys = $bindable<string[] | undefined>(undefined),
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
    children,
  }: Props = $props()

  let isControlled = untrack(() => selectedKeys !== undefined)
  let lastEmittedSelection: string[] | undefined

  const { attachRoot, focus: focusRoot, onclick, onkeydown, onfocusin, onfocusout } = createCollection('menu', () => {
    const currentSelected = selectedKeys === undefined ? undefined : [...selectedKeys]
    if (currentSelected === undefined) {
      isControlled = false
    } else if (!sameKeyList(currentSelected, lastEmittedSelection)) {
      isControlled = true
    }
    return {
      selectionMode,
      selectedKeys: isControlled ? currentSelected : undefined,
      defaultSelectedKeys: defaultSelectedKeys === undefined ? undefined : [...defaultSelectedKeys],
      disabledKeys: disabledKeys === undefined ? undefined : [...disabledKeys],
      disabled,
      disallowEmptySelection,
      orientation,
      loop,
      closeOnSelect,
      onSelectionChange: (keys) => {
        lastEmittedSelection = [...keys]
        selectedKeys = keys
        onSelectionChange?.(keys)
      },
      onAction: (key) => onAction?.(key),
      onClose: (reason) => onClose?.(reason),
    }
  })

  export function focus(options?: FocusOptions) {
    focusRoot(options)
  }
</script>

<div
  {@attach attachRoot}
  aria-label={ariaLabel ?? label}
  aria-labelledby={ariaLabelledby}
  aria-describedby={ariaDescribedby}
  class="menu"
  role="menu"
  tabindex={-1}
  data-collection="menu"
  {onclick}
  {onkeydown}
  {onfocusin}
  {onfocusout}
>
  {#if children}{@render children()}{/if}
</div>
