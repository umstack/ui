<script lang="ts">
  import '@umstack/core/css/toast'
  import type { ToastPlacement, ToastQueue, ToastQueueSnapshot } from '@umstack/core'
  import { setContext, untrack, type Snippet } from 'svelte'
  import type { ClassValue } from 'svelte/elements'
  import Toast from './Toast.svelte'
  import ToastRegion from './ToastRegion.svelte'
  import { TOAST_QUEUE_KEY, defaultToastQueue, type ToastContent } from './toast-queue.js'

  interface Props {
    queue?: ToastQueue<ToastContent>
    placement?: ToastPlacement
    label?: string
    class?: ClassValue
    children?: Snippet
  }

  let {
    queue,
    placement,
    label = 'Notifications',
    class: className,
    children,
  }: Props = $props()

  const activeQueue = $derived(queue ?? defaultToastQueue)
  setContext(TOAST_QUEUE_KEY, () => activeQueue)

  // Start with the empty server snapshot for hydration safety; $effect syncs on the client.
  let snapshot = $state.raw<ToastQueueSnapshot<ToastContent>>(
    untrack(() => activeQueue.getServerSnapshot()),
  )
  let regionEl: HTMLDivElement | undefined = $state(undefined)
  let previousFocus: HTMLElement | null = null
  let focusedToast: { id: string; index: number } | null = null
  let pendingFocus: { index: number } | null = null

  $effect(() => {
    const currentQueue = activeQueue
    snapshot = currentQueue.getSnapshot()
    return currentQueue.subscribe(() => {
      snapshot = currentQueue.getSnapshot()
    })
  })

  $effect(() => {
    const region = regionEl
    if (!region) return

    const onFocusIn = (event: FocusEvent) => {
      if (event.relatedTarget instanceof HTMLElement && !region.contains(event.relatedTarget)) {
        previousFocus = event.relatedTarget
      }
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-toast-id]') : null
      const id = target?.dataset.toastId
      if (id) {
        const index = snapshot.visible.findIndex((item) => item.id === id)
        focusedToast = { id, index: Math.max(0, index) }
      }
    }

    const onFocusOut = (event: FocusEvent) => {
      if (event.relatedTarget instanceof Node && !region.contains(event.relatedTarget)) {
        focusedToast = null
      }
    }

    region.addEventListener('focusin', onFocusIn)
    region.addEventListener('focusout', onFocusOut)
    return () => {
      region.removeEventListener('focusin', onFocusIn)
      region.removeEventListener('focusout', onFocusOut)
    }
  })

  $effect(() => {
    const visible = snapshot.visible
    const focused = focusedToast
    const focusedRemoved = focused !== null && !visible.some((item) => item.id === focused.id)
    const pending = pendingFocus
    if (!pending && !focusedRemoved) return

    const targetIndex = pending ? pending.index : focused!.index
    pendingFocus = null
    focusedToast = null

    const region = regionEl
    const toasts = region ? Array.from(region.querySelectorAll<HTMLElement>('.toast')) : []
    const nextClose = toasts[targetIndex]?.querySelector<HTMLButtonElement>('.toast-close')
      ?? toasts[targetIndex - 1]?.querySelector<HTMLButtonElement>('.toast-close')
      ?? region?.querySelector<HTMLButtonElement>('.toast-close')

    if (nextClose?.isConnected) {
      nextClose.focus()
    } else if (previousFocus?.isConnected) {
      previousFocus.focus()
    }
  })

  function dismissToast(id: string) {
    const index = snapshot.visible.findIndex((item) => item.id === id)
    const region = regionEl
    if (region) {
      const toastEl = Array.from(region.querySelectorAll<HTMLElement>('[data-toast-id]'))
        .find((node) => node.dataset.toastId === id)
      if (toastEl?.contains(document.activeElement)) {
        pendingFocus = { index: Math.max(0, index) }
      }
    }
    activeQueue.dismiss(id)
  }
</script>

{#if children}{@render children()}{/if}
<ToastRegion bind:regionEl {placement} {label} class={className}>
  {#each snapshot.visible as item (item.id)}
    <Toast
      toastId={item.id}
      timerRevision={item.timerRevision}
      title={item.title}
      description={item.description}
      icon={item.icon}
      action={item.action}
      color={item.color}
      variant={item.variant}
      closeable={item.closeable}
      duration={item.duration}
      onclose={() => dismissToast(item.id)}
    />
  {/each}
</ToastRegion>
