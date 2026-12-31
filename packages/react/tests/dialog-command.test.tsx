import { act, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { dialogCommandContract, type DialogCommandOptions } from '../../core/test-support/dialog-command-contract.js'
import { AlertDialog } from '../src/alert-dialog.js'
import { Drawer } from '../src/drawer.js'
import { Modal } from '../src/modal.js'

const components = { modal: Modal, drawer: Drawer, 'alert-dialog': AlertDialog }

dialogCommandContract('React', async ({ kind, id, accept, extra }) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let state = false
  function Example({ Component }: { Component: typeof components[DialogCommandOptions['kind']] }) {
    const [open, setOpen] = useState(false)
    state = open
    return <Component {...extra} id={id} open={open} onOpenChange={next => { if (accept) setOpen(next) }} />
  }
  await act(() => root.render(<Example Component={components[kind]} />))
  return {
    container,
    isOpen: () => state,
    flush: () => act(async () => {}),
    destroy: async () => {
      await act(() => root.unmount())
      vi.unstubAllGlobals()
    },
  }
})

it('does not report a close from Drawer when a button opens it', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const onClose = vi.fn()
  const onOpenChange = vi.fn()
  await act(() => root.render(<Drawer open={false} onOpenChange={onOpenChange} onClose={onClose} />))
  await act(() => container.querySelector('dialog')!.dispatchEvent(Object.assign(new Event('command', { cancelable: true }), { command: 'show-modal' })))
  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true, { reason: 'action', returnValue: '' })
  expect(onClose).not.toHaveBeenCalled()
  await act(() => root.unmount())
  container.remove()
  vi.unstubAllGlobals()
})
