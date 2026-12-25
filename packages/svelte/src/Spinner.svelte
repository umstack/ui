<script lang="ts">
  import '@umstack/core/css/spinner'
  import type { SpinnerVariant, SemanticColor, Size } from '@umstack/core/types'
  import { useI18n } from './i18n.svelte.js'

  interface Props {
    variant?: SpinnerVariant
    color?: SemanticColor
    size?: Size
    label?: string
    disableAnimation?: boolean
  }

  let {
    variant = 'default',
    color,
    size,
    label,
    disableAnimation = false,
  }: Props = $props()

  const i18n = useI18n()
</script>

<div
  class="spinner"
  role="status"
  aria-label={label || i18n.t('spinner.label', 'Loading')}
  data-variant={variant !== 'default' ? variant : undefined}
  data-color={color}
  data-size={size}
  data-disable-animation={disableAnimation || undefined}
>
  {#if variant === 'wave'}
    <span class="spinner-wave-bar"></span>
    <span class="spinner-wave-bar"></span>
    <span class="spinner-wave-bar"></span>
  {/if}
  {#if variant === 'dots'}
    <span class="spinner-dot"></span>
    <span class="spinner-dot"></span>
    <span class="spinner-dot"></span>
  {/if}
  {#if label}
    <span class="spinner-label">{label}</span>
  {/if}
</div>
