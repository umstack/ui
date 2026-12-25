<script lang="ts">
  import '@umstack/core/css/dropdown'
  import '@umstack/core/css/button'
  import { controlledDismiss } from '@umstack/core'
  import { onMount, untrack, type Snippet } from 'svelte'
  import { createAttachmentKey, type Attachment } from 'svelte/attachments'
  import { hidePopup, showPopup, type OverlayTriggerProps } from './overlay.js'
  import { useI18n } from './i18n.svelte.js'

  interface Props {
    open?: boolean
    defaultOpen?: boolean
    closeOnSelect?: boolean
    disableAnimation?: boolean
    triggerAsChild?: boolean
    trigger?: Snippet<[OverlayTriggerProps]>
    children?: Snippet
    onOpenChange?: (open: boolean) => void
  }

  let {
    defaultOpen = false,
    open = $bindable<boolean | undefined>(undefined),
    closeOnSelect = true,
    disableAnimation = false,
    triggerAsChild = false,
    trigger,
    children,
    onOpenChange,
  }: Props = $props()

  let triggerRef: HTMLElement | undefined = $state(undefined)
  let menuRef: HTMLElement | undefined = $state(undefined)
  let authoredTriggerId: string | undefined = $state(undefined)

  const i18n = useI18n()
  const componentId = $props.id()
  const id = `dropdown-${componentId}`
  const triggerId = `${id}-trigger`
  const attachmentKey = createAttachmentKey()
  const controlled = untrack(() => open !== undefined)
  let nativeOpen = $state(untrack(() => Boolean(defaultOpen)))
  const isOpen = $derived(controlled ? Boolean(open) : nativeOpen)
  const resolvedTriggerId = $derived(authoredTriggerId || triggerId)
  let lastReportedOpen = untrack(() => isOpen)
  let pendingFocus: 'first' | 'last' | undefined
  let disposed = false

  const dismiss = controlledDismiss(
    () => [menuRef, triggerRef],
    () => {
      if (controlled && open) {
        open = false
        onOpenChange?.(false)
      }
    },
  )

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
    } else if (menuRef) {
      hidePopup(menuRef)
    }
    if (restoreFocus) triggerRef?.focus()
  }

  onMount(() => {
    if (!controlled && defaultOpen && menuRef) {
      showPopup(menuRef, triggerRef)
    }
    return () => {
      disposed = true
      dismiss(false)
      if (menuRef) hidePopup(menuRef)
    }
  })

  $effect(() => {
    if (!controlled || !menuRef) return
    if (open) showPopup(menuRef, triggerRef)
    else hidePopup(menuRef)
    dismiss(Boolean(open))
  })

  function handleTriggerClick(e: Event) {
    if (e.defaultPrevented || !controlled) return
    e.preventDefault()
    const next = !open
    open = next
    onOpenChange?.(next)
  }

  function handleTriggerKeydown(e: KeyboardEvent) {
    if (e.defaultPrevented) return
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const target = e.key === 'ArrowDown' ? 'first' : 'last'
    if (menuRef?.matches(':popover-open')) {
      focusItem(target === 'first' ? 0 : -1)
      return
    }
    pendingFocus = target
    if (controlled) {
      if (!open) {
        open = true
        onOpenChange?.(true)
      }
    } else if (menuRef) {
      showPopup(menuRef, triggerRef)
    }
  }

  const attachTrigger: Attachment<HTMLElement> = (element) => {
    triggerRef = element
    authoredTriggerId = element.id || undefined
    element.addEventListener('click', handleTriggerClick)
    element.addEventListener('keydown', handleTriggerKeydown)
    return () => {
      element.removeEventListener('click', handleTriggerClick)
      element.removeEventListener('keydown', handleTriggerKeydown)
      if (triggerRef === element) {
        triggerRef = undefined
        authoredTriggerId = undefined
      }
    }
  }

  const triggerProps: OverlayTriggerProps = $derived({
    id: triggerId,
    type: 'button',
    class: 'dropdown-trigger',
    popovertarget: !controlled ? id : undefined,
    'aria-controls': id,
    'aria-haspopup': 'menu',
    'aria-expanded': isOpen,
    'data-open': isOpen ? 'true' : undefined,
    [attachmentKey]: attachTrigger,
  })

  function handleToggle(e: Event) {
    if (disposed || !menuRef) return
    const domOpen = Boolean(menuRef.matches(':popover-open'))
    const toggleEvent = e as ToggleEvent
    const nextOpen = 'newState' in toggleEvent
      ? toggleEvent.newState === 'open'
      : domOpen
    if (nextOpen !== domOpen) return
    nativeOpen = nextOpen
    if (controlled) {
      if (Boolean(open) !== nextOpen) {
        open = nextOpen
        onOpenChange?.(nextOpen)
      }
    } else if (nextOpen !== lastReportedOpen) {
      lastReportedOpen = nextOpen
      onOpenChange?.(nextOpen)
    }
    if (nextOpen) {
      const target = pendingFocus
      pendingFocus = undefined
      focusItem(target === 'last' ? -1 : 0)
    }
  }

  function handleMenuClick(e: Event) {
    if (!closeOnSelect) return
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
      case 'Enter':
      case ' ':
        if (index >= 0) list[index]!.click()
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
  {#if triggerAsChild}
    {@render trigger(triggerProps)}
  {:else}
    <button
      bind:this={triggerRef}
      id={triggerId}
      type="button"
      class="dropdown-trigger btn"
      data-variant="flat"
      data-color="default"
      popovertarget={!controlled ? id : undefined}
      aria-controls={id}
      aria-haspopup="menu"
      aria-expanded={isOpen}
      data-open={isOpen ? 'true' : undefined}
      onclick={handleTriggerClick}
      onkeydown={handleTriggerKeydown}
    >
      {@render trigger(triggerProps)}
    </button>
  {/if}
{/if}
<div
  bind:this={menuRef}
  {id}
  class="dropdown"
  popover={controlled ? 'manual' : 'auto'}
  role="menu"
  dir={i18n.hasProvider ? i18n.direction : undefined}
  tabindex={-1}
  aria-labelledby={trigger ? resolvedTriggerId : undefined}
  data-disable-animation={disableAnimation || undefined}
  ontoggle={handleToggle}
  onclick={handleMenuClick}
  onkeydown={handleMenuKeydown}
>
  {#if children}{@render children()}{/if}
</div>
