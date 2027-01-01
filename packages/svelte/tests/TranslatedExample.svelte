<script lang="ts">
  import { untrack, type Component } from 'svelte'
  import type { I18nConfig } from '@umstack/core'
  import { I18nProvider } from '../src/i18n.js'

  let { Example, initial }: { Example: Component; initial: I18nConfig } = $props()
  let config = $state.raw(untrack(() => initial))

  export function update(next: I18nConfig) {
    config = next
  }
</script>

<I18nProvider locale={config.locale} locales={config.locales}>
  <Example />
</I18nProvider>
