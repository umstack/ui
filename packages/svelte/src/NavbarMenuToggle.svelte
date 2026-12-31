<script lang="ts">
  import '@umstack/core/css/navbar'
  import type { Snippet } from 'svelte'
  import { useI18n } from './i18n.svelte.js'

  interface Props {
    isOpen?: boolean
    onChange?: (isOpen: boolean) => void
    children?: Snippet
  }

  let { isOpen, onChange, children }: Props = $props()

  const i18n = useI18n()

  function handleClick() {
    onChange?.(!isOpen)
  }
</script>

<button
  type="button"
  class="navbar-toggle"
  aria-label={i18n.t('navbar.toggleNavigation', 'Toggle navigation')}
  aria-expanded={!!isOpen}
  onclick={handleClick}
>
  {#if children}
    {@render children()}
  {:else}
    <span class="navbar-toggle-icon" aria-hidden="true">&#x2630;</span>
  {/if}
</button>
