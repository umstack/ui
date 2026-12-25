<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { UnsavedChangesBarController, cls } from '@umstack/core'
  import type { UnsavedChangesBarProps } from './unsaved-changes-bar.js'
  import '@umstack/core/css/unsaved-changes-bar'

  let { class: className, ...options }: UnsavedChangesBarProps = $props()
  let root: HTMLDivElement
  let controller: UnsavedChangesBarController | undefined

  onMount(() => {
    controller = new UnsavedChangesBarController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    Object.values(options)
    untrack(() => controller?.sync())
  })
</script>

<div bind:this={root} class={cls('unsaved-changes-bar', className)} hidden></div>
