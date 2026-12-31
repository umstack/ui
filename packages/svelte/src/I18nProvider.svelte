<script lang="ts">
  import '@umstack/core/css/locale'
  import type { Snippet } from 'svelte'
  import { createI18nContext } from '@umstack/core'
  import type { I18nConfig } from '@umstack/core'
  import { getParentI18nContext, setI18nContext } from './i18n.svelte.js'

  export interface Props extends I18nConfig {
    wrapper?: boolean
    children?: Snippet
  }

  let { locale, direction, locales, messages, wrapper = true, children }: Props = $props()

  const parent = getParentI18nContext()
  const ctx = $derived(createI18nContext({ locale, direction, locales, messages }, parent?.current))
  setI18nContext(() => ctx)
</script>

{#if wrapper !== false}
  <div data-um-locale="" lang={ctx.locale} dir={ctx.direction}>
    {@render children?.()}
  </div>
{:else}
  {@render children?.()}
{/if}
