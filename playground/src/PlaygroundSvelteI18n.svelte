<script lang="ts">
  import type { Component } from 'svelte'
  import { I18nProvider } from '@umstack/svelte/i18n'
  import { getActiveDemoI18n, subscribeLocale } from './i18n'

  let {
    component: Target,
    componentProps = {},
  }: {
    component: Component<any>
    componentProps?: Record<string, unknown>
  } = $props()

  let demo = $state(getActiveDemoI18n())
  $effect(() => subscribeLocale(() => { demo = getActiveDemoI18n() }))
</script>

<I18nProvider locale={demo.locale} direction={demo.direction} locales={demo.locales} wrapper={false}>
  <Target {...componentProps} />
</I18nProvider>
