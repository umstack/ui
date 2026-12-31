<script lang="ts">
  import { describeTooltipTrigger, tooltipPlacementSide } from '@umstack/core'
  import '@umstack/core/css/tooltip'
  import type { TooltipPlacement, TooltipColor, Radius } from '@umstack/core/types'
  import type { Snippet } from 'svelte'
  import { useI18n } from './i18n.svelte.js'

  interface Props {
    content: string
    color?: TooltipColor
    radius?: Radius
    placement?: TooltipPlacement
    delay?: number
    closeDelay?: number
    showArrow?: boolean
    isDisabled?: boolean
    disableAnimation?: boolean
    children?: Snippet
  }

  let {
    content,
    color,
    radius = 'sm',
    placement = 'top',
    delay = 0,
    closeDelay = 0,
    showArrow = false,
    isDisabled = false,
    disableAnimation = false,
    children,
  }: Props = $props()

  let tooltipRef: HTMLElement | undefined
  let triggerRef: HTMLElement | undefined = $state(undefined)
  let showTimeout: ReturnType<typeof setTimeout> | undefined
  let hideTimeout: ReturnType<typeof setTimeout> | undefined
  let escapeListening = false

  const i18n = useI18n()
  const id = $props.id()
  const anchorName = `--tooltip-anchor-${id}`

  function attachEscape() {
    if (escapeListening || typeof window === 'undefined') return
    escapeListening = true
    window.addEventListener('keydown', handleKeydown)
  }

  function detachEscape() {
    if (!escapeListening || typeof window === 'undefined') return
    escapeListening = false
    window.removeEventListener('keydown', handleKeydown)
  }

  $effect(() => {
    return () => {
      clearTimeouts()
      detachEscape()
    }
  })

  $effect(() => {
    return triggerRef && !isDisabled ? describeTooltipTrigger(triggerRef, id) : undefined
  })

  const side = $derived(tooltipPlacementSide(placement))
  const offset = $derived(showArrow ? 7 : 3)

  function clearTimeouts() {
    if (showTimeout) { clearTimeout(showTimeout); showTimeout = undefined }
    if (hideTimeout) { clearTimeout(hideTimeout); hideTimeout = undefined }
  }

  function showTooltip(delayMs: number) {
    if (isDisabled) return
    clearTimeouts()
    showTimeout = setTimeout(() => {
      if (!tooltipRef) return
      try { if (!tooltipRef.matches(':popover-open')) tooltipRef.showPopover() } catch {}
      tooltipRef.setAttribute('data-open', '')
      triggerRef?.setAttribute('data-open', '')
      attachEscape()
      showTimeout = undefined
    }, delayMs)
  }

  function hideTooltip(delayMs: number) {
    clearTimeouts()
    hideTimeout = setTimeout(() => {
      if (!tooltipRef) return
      try { if (tooltipRef.matches(':popover-open')) tooltipRef.hidePopover() } catch {}
      tooltipRef.removeAttribute('data-open')
      triggerRef?.removeAttribute('data-open')
      detachEscape()
      hideTimeout = undefined
    }, delayMs)
  }

  function handleFocusout() {
    requestAnimationFrame(() => {
      if (!triggerRef?.contains(document.activeElement)) {
        hideTooltip(closeDelay)
      }
    })
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') hideTooltip(0)
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -- The wrapper only follows the pointer and focus of the control inside it. -->
<span
  bind:this={triggerRef}
  class="tooltip-trigger"
  style="anchor-name: {anchorName}"
  aria-describedby={!isDisabled ? id : undefined}
  data-disabled={isDisabled || undefined}
  onpointerenter={() => showTooltip(delay)}
  onpointerleave={() => hideTooltip(closeDelay)}
  onfocusin={() => showTooltip(delay)}
  onfocusout={handleFocusout}
>
  {#if children}{@render children()}{/if}
</span>
<div
  bind:this={tooltipRef}
  {id}
  class="tooltip"
  popover="manual"
  dir={i18n.hasProvider ? i18n.direction : undefined}
  data-color={color}
  data-radius={radius}
  data-placement={placement}
  data-side={side}
  style="position-anchor: {anchorName}; --tooltip-offset: {offset}px"
  role={!isDisabled ? 'tooltip' : undefined}
  aria-hidden={isDisabled ? 'true' : undefined}
  data-disabled={isDisabled || undefined}
  data-show-arrow={showArrow || undefined}
  data-disable-animation={disableAnimation || undefined}
>
  {#if showArrow}<span class="tooltip-arrow" aria-hidden="true"></span>{/if}
  <div class="tooltip-content">{content}</div>
</div>
