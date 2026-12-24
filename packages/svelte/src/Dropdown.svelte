<script lang="ts">
  import '@umstack/core/css/dropdown'
  import { onMount, untrack, type Snippet } from 'svelte'

  interface Props {
    open?: boolean
    defaultOpen?: boolean
    disableAnimation?: boolean
    trigger?: Snippet
    children?: Snippet
    onOpenChange?: (open: boolean) => void
  }

  let {
    defaultOpen = false,
    open = $bindable<boolean | undefined>(undefined),
    disableAnimation = false,
    trigger,
    children,
    onOpenChange,
  }: Props = $props()

  let triggerRef: HTMLButtonElement | undefined = $state(undefined)
  let menuRef: HTMLElement | undefined = $state(undefined)

  const componentId = $props.id()
  const id = `dropdown-${componentId}`
  const triggerId = `${id}-trigger`
  const controlled = untrack(() => open !== undefined)
  let nativeOpen = $state(untrack(() => Boolean(defaultOpen)))
  const isOpen = $derived(controlled ? Boolean(open) : nativeOpen)
  let pendingFocus: 'first' | 'last' | undefined

  function getItems(): HTMLElement[] {
    if (!menuRef) return []
    const result: HTMLElement[] = []
    for (const el of menuRef.querySelectorAll<HTMLElement>('.dropdown-item')) {
      if (!el.hasAttribute('data-disabled') && !(el as HTMLButtonElement).disabled) {
        result.push(el)
      }
    }
    return result
  }

  function focusItem(index: number) {
    const list = getItems()
    if (list.length === 0) return
    list[(index + list.length) % list.length]!.focus()
  }

  function closeMenu(restoreFocus: boolean) {
    if (controlled) {
      if (open) {
        open = false
        onOpenChange?.(false)
      }
    } else if (menuRef?.matches(':popover-open')) {
      try { menuRef.hidePopover() } catch {}
    }
    if (restoreFocus) triggerRef?.focus()
  }

  onMount(() => {
    if (!controlled && defaultOpen && menuRef) {
      try {
        if (!menuRef.matches(':popover-open')) menuRef.showPopover()
      } catch {}
    }
    return () => {
      if (menuRef?.matches(':popover-open')) {
        try { menuRef.hidePopover() } catch {}
      }
    }
  })

  $effect(() => {
    if (!controlled || !menuRef) return
    try {
      if (open && !menuRef.matches(':popover-open')) {
        menuRef.showPopover()
      } else if (!open && menuRef.matches(':popover-open')) {
        menuRef.hidePopover()
      }
    } catch {}
  })

  function handleTriggerClick(e: Event) {
    if (!controlled) return
    e.preventDefault()
    open = !open
    onOpenChange?.(open)
  }

  function handleTriggerKeydown(e: KeyboardEvent) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const target = e.key === 'ArrowDown' ? 'first' : 'last'
    if (menuRef?.matches(':popover-open')) {
      focusItem(target === 'first' ? 0 : -1)
      return
    }
    pendingFocus = target
    if (controlled) {
      open = true
      onOpenChange?.(true)
    } else {
      try { menuRef?.showPopover() } catch {}
    }
  }

  function handleToggle(e: Event) {
    const toggleEvent = e as ToggleEvent
    const nextOpen = 'newState' in toggleEvent
      ? toggleEvent.newState === 'open'
      : Boolean(menuRef?.matches(':popover-open'))
    nativeOpen = nextOpen
    if (controlled && Boolean(open) !== nextOpen) {
      open = nextOpen
      onOpenChange?.(nextOpen)
    } else if (!controlled) {
      onOpenChange?.(nextOpen)
    }
    if (nextOpen) {
      const target = pendingFocus
      pendingFocus = undefined
      focusItem(target === 'last' ? -1 : 0)
    }
  }

  function handleMenuClick(e: Event) {
    const item = (e.target as Element | null)?.closest('.dropdown-item')
    if (!item || item.hasAttribute('data-disabled') || (item as HTMLButtonElement).disabled) return
    closeMenu(true)
  }

  function handleMenuKeydown(e: KeyboardEvent) {
    const list = getItems()
    const index = list.indexOf(document.activeElement as HTMLElement)
    switch (e.key) {
      case 'ArrowDown':
        focusItem(index + 1)
        break
      case 'ArrowUp':
        focusItem(index < 0 ? -1 : index - 1)
        break
      case 'Home':
        focusItem(0)
        break
      case 'End':
        focusItem(-1)
        break
      case 'Escape':
        closeMenu(true)
        break
      case 'Tab':
        closeMenu(false)
        return
      default:
        return
    }
    e.preventDefault()
    e.stopPropagation()
  }
</script>

{#if trigger}
  <button
    bind:this={triggerRef}
    id={triggerId}
    type="button"
    class="dropdown-trigger"
    popovertarget={!controlled ? id : undefined}
    aria-controls={id}
    aria-haspopup="menu"
    aria-expanded={isOpen}
    data-open={isOpen ? 'true' : undefined}
    onclick={handleTriggerClick}
    onkeydown={handleTriggerKeydown}
  >
    {@render trigger()}
  </button>
{/if}
<div
  bind:this={menuRef}
  {id}
  class="dropdown"
  popover={controlled ? 'manual' : 'auto'}
  role="menu"
  tabindex={-1}
  aria-labelledby={trigger ? triggerId : undefined}
  data-disable-animation={disableAnimation || undefined}
  ontoggle={handleToggle}
  onclick={handleMenuClick}
  onkeydown={handleMenuKeydown}
>
  {#if children}{@render children()}{/if}
</div>
