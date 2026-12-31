import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { dialogCommandContract } from '../../core/test-support/dialog-command-contract.js'
import { AlertDialog } from '../src/alert-dialog.js'
import { Drawer } from '../src/drawer.js'
import { Modal } from '../src/modal.js'

const components = { modal: Modal, drawer: Drawer, 'alert-dialog': AlertDialog }

dialogCommandContract('Solid', ({ kind, id, accept, extra }) => {
  const container = document.createElement('div')
  document.body.append(container)
  const [open, setOpen] = createSignal(false)
  const Dialog = components[kind]
  const dispose = render(() => (
    <Dialog {...extra} id={id} open={open()} onOpenChange={next => { if (accept) setOpen(next) }}>Review</Dialog>
  ), container)
  return { container, isOpen: () => open(), flush: () => { flush() }, destroy: dispose }
})
