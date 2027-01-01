<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { UnsavedChangesBarController, cls } from '@umstack/core'
  import type { UnsavedChangesBarProps } from './unsaved-changes-bar.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/unsaved-changes-bar'

  let { class: className, ...options }: UnsavedChangesBarProps = $props()
  const contextI18n = useI18n()
  const localized = $derived({ ...options, i18n: options.i18n ?? contextI18n.current })
  let root: HTMLDivElement
  let controller: UnsavedChangesBarController | undefined

  onMount(() => {
    controller = new UnsavedChangesBarController(root, () => localized)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    Object.values(localized)
    untrack(() => controller?.sync())
  })
</script>

<div bind:this={root} class={cls('unsaved-changes-bar', className)} hidden></div>
