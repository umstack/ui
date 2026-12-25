<script lang="ts">
  import '@umstack/core/css/toast'
  import { ToastTimer, bindToastTimer } from '@umstack/core'
  import { onMount, type Snippet } from 'svelte'
  import type { ToastContent } from './toast-queue.js'
  import { useI18n } from './i18n.svelte.js'

  interface Props {
    color?: string
    variant?: string
    closeable?: boolean
    exiting?: boolean
    duration?: number
    toastId?: string
    timerRevision?: number
    title?: ToastContent
    description?: ToastContent
    icon?: ToastContent
    action?: ToastContent
    children?: Snippet
    onclose?: () => void
  }

  let {
    color,
    variant,
    closeable = false,
    exiting = false,
    duration,
    toastId,
    timerRevision = 0,
    title,
    description,
    icon,
    action,
    children,
    onclose,
  }: Props = $props()

  const i18n = useI18n()
  let toastRef: HTMLDivElement | undefined
  let dismissed = false
  let mounted = false
  let lastDuration = -1
  let lastRevision = -1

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
    lastRevision = timerRevision
    if (resolvedDuration > 0) timer.start(resolvedDuration)
    return () => {
      mounted = false
      unbind()
      timer.stop()
    }
  })

  $effect(() => {
    const ms = resolvedDuration
    const rev = timerRevision
    if (!mounted || dismissed) return
    if (ms !== lastDuration || rev !== lastRevision) {
      lastDuration = ms
      lastRevision = rev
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
  data-toast-id={toastId}
  inert={exiting}
>
  {#if icon}
    <span class="toast-icon" aria-hidden="true">
      {#if typeof icon === 'function'}{@render icon()}{:else}{icon}{/if}
    </span>
  {/if}
  <div class="toast-body">
    {#if title}
      <div class="toast-title">
        {#if typeof title === 'function'}{@render title()}{:else}{title}{/if}
      </div>
    {/if}
    {#if children}
      <div class="toast-description">{@render children()}</div>
    {:else if description}
      <div class="toast-description">
        {#if typeof description === 'function'}{@render description()}{:else}{description}{/if}
      </div>
    {/if}
  </div>
  {#if action}
    <div class="toast-action">
      {#if typeof action === 'function'}{@render action()}{:else}{action}{/if}
    </div>
  {/if}
  {#if closeable}
    <button type="button" class="toast-close" aria-label={i18n.t('toast.dismiss', 'Dismiss')} onclick={dismiss}>
      <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="18" x2="6" y1="6" y2="18" />
        <line x1="6" x2="18" y1="6" y2="18" />
      </svg>
    </button>
  {/if}
  {#if resolvedDuration > 0}
    {#key `${resolvedDuration}-${timerRevision}`}
      <div class="toast-progress" aria-hidden="true" style="--toast-duration: {resolvedDuration}ms"></div>
    {/key}
  {/if}
</div>
