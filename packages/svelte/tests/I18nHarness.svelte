<script lang="ts">
  import { untrack } from 'svelte'
  import type { I18nContractState } from '../../core/test-support/i18n-contract.js'
  import { I18nProvider } from '../src/i18n.js'
  import I18nProbe from './I18nProbe.svelte'

  let { initial }: { initial: I18nContractState } = $props()
  let state = $state<I18nContractState>(untrack(() => initial))

  export function update(next: I18nContractState) {
    state = next
  }
</script>

{#if state.provider}
  <I18nProvider
    locale={state.provider.locale}
    direction={state.provider.direction}
    locales={state.provider.locales}
    messages={state.provider.messages}
  >
    <I18nProbe prefix="" carouselLabels={state.carouselLabels} />
    {#if state.nested}
      <I18nProvider
        locale={state.nested.locale}
        direction={state.nested.direction}
        locales={state.nested.locales}
        messages={state.nested.messages}
      >
        <I18nProbe prefix="nested" />
      </I18nProvider>
    {/if}
  </I18nProvider>
{:else}
  <I18nProbe prefix="" carouselLabels={state.carouselLabels} />
{/if}
