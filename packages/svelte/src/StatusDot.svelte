<script lang="ts">
  import { resolveStatusDot } from '@umstack/core'
  import type { StatusDotProps } from './status-dot.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/status-dot'

  let {
    status, label, size = 'md', pulse, live, disableAnimation, i18n: propsI18n,
    children, class: className, ...rest
  }: StatusDotProps = $props()

  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  const view = $derived(resolveStatusDot({ status, label, size, pulse, live, disableAnimation, i18n }))
</script>

<span
  {...rest}
  class={['status-dot', className]}
  data-status={view.status}
  data-tone={view.tone}
  data-shape={view.shape}
  data-size={size}
  data-pulse={view.pulse ? '' : undefined}
  data-disable-animation={disableAnimation ? '' : undefined}
  role={view.role}
  aria-live={view.ariaLive}
>
  <span class="status-dot-indicator" aria-hidden="true"></span>
  <span class="status-dot-label">{#if children}{@render children()}{:else}{view.label}{/if}</span>
</span>
