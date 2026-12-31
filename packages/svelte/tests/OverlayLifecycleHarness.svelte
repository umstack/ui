<script lang="ts">
  import type { OverlayQueue } from '@umstack/core'
  import { Drawer, DrawerBody, DrawerHeader, Modal, ModalBody, ModalHeader } from '../src/index.js'

  let {
    mode,
    initialOuterOpen = false,
    queue,
  }: {
    mode: 'nested' | 'queued' | 'non-modal' | 'enhanced'
    initialOuterOpen?: boolean
    queue?: OverlayQueue
  } = $props()

  let outerOpen = $state(false)
  let innerOpen = $state(false)
  let showFirst = $state(true)

  $effect.pre(() => {
    if (initialOuterOpen) outerOpen = true
  })

  export function setOuterOpen(next: boolean) { outerOpen = next }
  export function setInnerOpen(next: boolean) { innerOpen = next }
  export function setShowFirst(next: boolean) { showFirst = next }
</script>

{#if mode === 'nested'}
  <Modal bind:open={outerOpen} aria-label="Outer">
    <ModalHeader>Outer</ModalHeader>
    <ModalBody><button id="inner-trigger" type="button">Open inner</button></ModalBody>
  </Modal>
  <Modal bind:open={innerOpen} aria-label="Inner">
    <ModalHeader>Inner</ModalHeader>
    <ModalBody>Nested</ModalBody>
  </Modal>
{:else if mode === 'queued'}
  {#if showFirst}
    <Modal bind:open={outerOpen} {queue} aria-label="First">
      <ModalHeader>First</ModalHeader>
    </Modal>
  {/if}
  <Modal bind:open={innerOpen} {queue} aria-label="Second">
    <ModalHeader>Second</ModalHeader>
  </Modal>
{:else if mode === 'non-modal'}
  <Drawer bind:open={outerOpen} nonModal>
    <DrawerHeader>Inspector</DrawerHeader>
    <DrawerBody>Details</DrawerBody>
  </Drawer>
{:else}
  <Modal bind:open={outerOpen} movable moveLabel="Move the window" fullScreenOnMobile>
    <ModalHeader>Window</ModalHeader>
    <ModalBody>Body</ModalBody>
  </Modal>
{/if}
