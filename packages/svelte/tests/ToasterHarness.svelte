<script lang="ts">
  import Toaster from '../src/Toaster.svelte'
  import type { ToastContent, ToastQueue } from '../src/toast.js'
  import ToasterDemoChild from './ToasterDemoChild.svelte'

  interface Props {
    queue: ToastQueue<ToastContent>
    placement?: 'top-right' | 'top-left' | 'top-center' | 'bottom-right' | 'bottom-left' | 'bottom-center'
    label?: string
    showDemo?: boolean
  }

  let { queue, placement, label = 'Notifications', showDemo = false }: Props = $props()
  let liveCount = $state(1)

  export function setLiveCount(next: number) {
    liveCount = next
  }

  export function addReactiveToast(onClose?: () => void) {
    return queue.add({
      title: 'First',
      description: liveDescription,
      color: 'primary',
      action: undoAction,
      onClose,
    })
  }
</script>

{#snippet liveDescription()}Count: {liveCount}{/snippet}
{#snippet undoAction()}<button type="button" class="undo">Undo</button>{/snippet}

{#if showDemo}
  <Toaster {queue} {placement} {label}>
    <ToasterDemoChild />
  </Toaster>
{:else}
  <Toaster {queue} {placement} {label} />
{/if}
