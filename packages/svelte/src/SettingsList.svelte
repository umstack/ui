<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { SettingsListController, type SettingsListOptions } from '@umstack/core'
  import type { SettingsListProps } from './settings-list.js'
  import '@umstack/core/css/settings-list'

  let {
    items, values, defaultValues, title, description, ariaLabel, divided = true, variant, size,
    disabled, readOnly, disableAnimation, onItemChange, onValuesChange, class: className, ...rest
  }: SettingsListProps = $props()

  let root: HTMLElement
  let controller: SettingsListController | undefined
  const options: SettingsListOptions = $derived({
    items, values, defaultValues, title, description, ariaLabel, divided, variant, size,
    disabled, readOnly, disableAnimation, onItemChange, onValuesChange,
  })

  onMount(() => {
    controller = new SettingsListController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })

  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<section {...rest} bind:this={root} class={['settings-list', className]} aria-label={ariaLabel}></section>
