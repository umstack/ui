<script lang="ts">
  import { onMount } from 'svelte'
  import { cls, CopyController } from '@umstack/core'
  import type { CopyButtonOptions, CopyState } from '@umstack/core'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/button'
  import '@umstack/core/css/copy-button'
  type Props = CopyButtonOptions & { class?: string }
  let p: Props = $props()
  const id = $props.id()
  const i18n = useI18n()
  let state = $state<CopyState>('idle')
  let controller: CopyController | undefined
  onMount(() => {
    controller = new CopyController({
      text: () => p.text,
      disabled: () => !!p.disabled,
      resetDelay: () => p.resetDelay ?? 2000,
      i18n: () => i18n.current,
      onStateChange: (value) => {
        state = value
      },
      onCopy: (text) => p.onCopy?.(text),
      onCopyError: (error, text) => p.onCopyError?.(error, text),
    })
    return () => controller?.dispose()
  })
  $effect(() => {
    p.text
    p.disabled
    controller?.sync()
  })
  const defaultLabel = $derived(i18n.t('copyButton.copy', 'Copy'))
  const feedback = $derived(
    state === 'pending'
      ? (p.pendingLabel ?? i18n.t('copyButton.copying', 'Copying…'))
      : state === 'copied'
        ? (p.copiedLabel ?? i18n.t('copyButton.copied', 'Copied'))
        : state === 'error'
          ? (p.errorLabel ?? i18n.t('copyButton.error', 'Not copied. Try again'))
          : '',
  )
</script>

<span class="copy-button-group"
  ><button
    type="button"
    class={cls('btn', 'copy-button', p.class)}
    title={p.title}
    disabled={p.disabled || !p.text || state === 'pending'}
    aria-busy={state === 'pending' || undefined}
    aria-label={p.iconOnly ? feedback || p.label || defaultLabel : undefined}
    aria-describedby={id}
    data-state={state}
    data-variant={p.variant ?? 'bordered'}
    data-color={p.color ?? 'default'}
    data-size={p.size ?? 'sm'}
    data-radius={p.radius}
    data-icon-only={p.iconOnly ? '' : undefined}
    data-disable-animation={p.disableAnimation ? '' : undefined}
    onclick={() => controller?.copy()}
    ><span class="copy-button-icons" aria-hidden="true"
      ><svg
        class="copy-button-icon copy-button-copy-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        ><rect x="9" y="9" width="13" height="13" rx="2" /><path
          d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"
        /></svg
      ><svg
        class="copy-button-icon copy-button-check-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"><path d="m5 12 4 4L19 6" /></svg
      ><svg
        class="copy-button-icon copy-button-error-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        ><circle cx="12" cy="12" r="10" /><path d="M12 8v5m0 3v.01" /></svg
      ><span class="copy-button-icon copy-button-pending-icon btn-spinner"
      ></span></span
    >{#if !p.iconOnly}<span class="copy-button-label"
        >{feedback || p.label || defaultLabel}</span
      >{/if}</button
  ><span
    {id}
    class="copy-button-status"
    role="status"
    aria-live="polite"
    aria-atomic="true">{feedback}</span
  ></span
>
