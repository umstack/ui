import { createRoot } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { dialogCommandContract } from '../../../core/test-support/dialog-command-contract.js'
import { AlertDialog } from '../alert-dialog.js'
import { Drawer } from '../drawer.js'
import { Modal } from '../modal.js'

const components = { modal: Modal, drawer: Drawer, 'alert-dialog': AlertDialog }

dialogCommandContract('Remix', ({ kind, id, accept, extra }) => {
  const container = document.createElement('div')
  document.body.append(container)
  const Dialog = components[kind]
  let open = false
  function Example(handle: Handle) {
    return () => (
      <Dialog {...extra} id={id} open={open} onOpenChange={next => {
        if (accept) open = next
        void handle.update()
      }}>Review</Dialog>
    )
  }
  const root = createRoot(container)
  root.render(<Example />)
  root.flush()
  return {
    container,
    isOpen: () => open,
    flush: async () => {
      root.flush()
      await Promise.resolve()
      root.flush()
    },
    destroy: () => root.dispose(),
  }
})
