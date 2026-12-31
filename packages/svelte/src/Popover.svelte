<script lang="ts">
  import '@umstack/core/css/popover'
  import '@umstack/core/css/button'
  import { controlledDismiss } from '@umstack/core'
  import type { PopoverPlacement } from '@umstack/core/types'
  import { onMount, untrack, type Snippet } from 'svelte'
  import { createAttachmentKey, type Attachment } from 'svelte/attachments'
  import {
    hidePopup,
    resolveAriaHasPopup,
    showPopup,
    type OverlayTriggerProps,
    type PopoverRole,
  } from './overlay.js'
  import { useI18n } from './i18n.svelte.js'

  interface Props {
    id?: string
    open?: boolean
    defaultOpen?: boolean
    placement?: PopoverPlacement
    showArrow?: boolean
    role?: PopoverRole
    disableAnimation?: boolean
    triggerAsChild?: boolean
    trigger?: Snippet<[OverlayTriggerProps]>
    children?: Snippet
    onOpenChange?: (open: boolean) => void
  }

  let {
    id: propsId,
    open = $bindable<boolean | undefined>(undefined),
    defaultOpen = false,
    placement = 'bottom',
    showArrow = false,
    role = 'dialog',
    disableAnimation = false,
    triggerAsChild = false,
    trigger,
    children,
    onOpenChange,
  }: Props = $props()

  let triggerRef: HTMLElement | undefined = $state(undefined)
  let popoverRef: HTMLElement | undefined = $state(undefined)

  const i18n = useI18n()
  const generatedId = $props.id()
  const resolvedId = $derived(propsId || generatedId)
  const attachmentKey = createAttachmentKey()
  const controlled = untrack(() => open !== undefined)
  let nativeOpen = $state(untrack(() => Boolean(defaultOpen)))
  const isOpen = $derived(controlled ? Boolean(open) : nativeOpen)
  const triggerHasPopup = $derived(resolveAriaHasPopup(role))
  let lastReportedOpen = untrack(() => isOpen)
  let disposed = false

  const dismiss = controlledDismiss(
    () => [popoverRef, triggerRef],
    () => {
      if (controlled && open) {
        open = false
        onOpenChange?.(false)
      }
    },
  )

  onMount(() => {
    if (!controlled && defaultOpen && popoverRef) {
      showPopup(popoverRef, triggerRef)
    }
    return () => {
      disposed = true
      dismiss(false)
      if (popoverRef) hidePopup(popoverRef)
    }
  })

  $effect(() => {
    if (!controlled || !popoverRef) return
    if (open) showPopup(popoverRef, triggerRef)
    else hidePopup(popoverRef)
    dismiss(Boolean(open))
  })

  function handleTriggerClick(e: Event) {
    if (e.defaultPrevented || !controlled) return
    e.preventDefault()
    const next = !open
    open = next
    onOpenChange?.(next)
  }

  const attachTrigger: Attachment<HTMLElement> = (element) => {
    triggerRef = element
    element.addEventListener('click', handleTriggerClick)
    return () => {
      element.removeEventListener('click', handleTriggerClick)
      if (triggerRef === element) triggerRef = undefined
    }
  }

  const triggerProps: OverlayTriggerProps = $derived({
    type: 'button',
    class: 'popover-trigger',
    popovertarget: !controlled ? resolvedId : undefined,
    'aria-controls': resolvedId,
    'aria-haspopup': triggerHasPopup,
    'aria-expanded': isOpen,
    'data-open': isOpen ? 'true' : undefined,
    [attachmentKey]: attachTrigger,
  })

  function handleToggle(e: Event) {
    if (disposed || !popoverRef) return
    const domOpen = Boolean(popoverRef.matches(':popover-open'))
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
  }
</script>

{#if trigger}
  {#if triggerAsChild}
    {@render trigger(triggerProps)}
  {:else}
    <button
      bind:this={triggerRef}
      type="button"
      class="popover-trigger btn"
      data-variant="flat"
      data-color="default"
      popovertarget={!controlled ? resolvedId : undefined}
      aria-controls={resolvedId}
      aria-haspopup={triggerHasPopup}
      aria-expanded={isOpen}
      data-open={isOpen ? 'true' : undefined}
      onclick={handleTriggerClick}
    >
      {@render trigger(triggerProps)}
    </button>
  {/if}
{/if}
<div
  bind:this={popoverRef}
  id={resolvedId}
  class="popover"
  popover={controlled ? 'manual' : 'auto'}
  {role}
  dir={i18n.hasProvider ? i18n.direction : undefined}
  data-placement={placement}
  data-disable-animation={disableAnimation || undefined}
  ontoggle={handleToggle}
>
  {#if showArrow}<span class="popover-arrow" aria-hidden="true"></span>{/if}
  {#if children}{@render children()}{/if}
</div>
