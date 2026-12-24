<script lang="ts">
  import '@umstack/core/css/toast'
  import { ToastTimer, bindToastTimer } from '@umstack/core'
  import { onMount, type Snippet } from 'svelte'

  interface Props {
    color?: string
    variant?: string
    closeable?: boolean
    exiting?: boolean
    duration?: number
    title?: Snippet
    icon?: Snippet
    children?: Snippet
    onclose?: () => void
  }

  let {
    color,
    variant,
    closeable = false,
    exiting = false,
    duration,
    title,
    icon,
    children,
    onclose,
  }: Props = $props()

  let toastRef: HTMLDivElement | undefined
  let dismissed = false
  let mounted = false
  let lastDuration = 0

  const resolvedDuration = $derived(
    duration !== undefined && Number.isFinite(duration) && duration > 0 ? duration : 0,
  )

  function dismiss() {
    if (dismissed) return
    dismissed = true
    timer.stop()
    onclose?.()
  }

  const timer = new ToastTimer(dismiss)

  onMount(() => {
    if (!toastRef) return
    mounted = true
    const unbind = bindToastTimer(toastRef, timer)
    lastDuration = resolvedDuration
    if (resolvedDuration > 0) timer.start(resolvedDuration)
    return () => {
      mounted = false
      unbind()
      timer.stop()
    }
  })

  $effect(() => {
    const ms = resolvedDuration
    if (!mounted || dismissed) return
    if (ms !== lastDuration) {
      lastDuration = ms
      timer.start(ms)
    }
  })
</script>

<div
  bind:this={toastRef}
  class="toast"
  role="alert"
  data-variant={variant}
  data-color={color}
  data-exiting={exiting ? 'true' : undefined}
  inert={exiting}
>
  {#if icon}<span class="toast-icon" aria-hidden="true">{@render icon()}</span>{/if}
  <div class="toast-body">
    {#if title}<div class="toast-title">{@render title()}</div>{/if}
    {#if children}<div class="toast-description">{@render children()}</div>{/if}
  </div>
  {#if closeable}
    <button type="button" class="toast-close" aria-label="Dismiss" onclick={dismiss}>
      <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="18" x2="6" y1="6" y2="18" />
        <line x1="6" x2="18" y1="6" y2="18" />
      </svg>
    </button>
  {/if}
  {#if resolvedDuration > 0}
    {#key resolvedDuration}
      <div class="toast-progress" aria-hidden="true" style="--toast-duration: {resolvedDuration}ms"></div>
    {/key}
  {/if}
</div>
