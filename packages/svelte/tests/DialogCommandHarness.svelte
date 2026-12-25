<script lang="ts">
  import type { DialogCommandOptions } from '../../core/test-support/dialog-command-contract.js'
  import { AlertDialog } from '../src/alert-dialog.js'
  import { Drawer } from '../src/drawer.js'
  import { Modal } from '../src/modal.js'

  let { kind, id, accept, extra }: DialogCommandOptions = $props()
  let open = $state(false)
  const Dialog = $derived({ modal: Modal, drawer: Drawer, 'alert-dialog': AlertDialog }[kind])

  export function isOpen() { return open }
</script>

<Dialog {...extra} {id} bind:open={() => open, next => { if (accept) open = next ?? false }}>Review</Dialog>
