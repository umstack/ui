import { dialogCommandContract } from '../../../core/test-support/dialog-command-contract.js'
import type { UmDialogBase } from '../elements/dialog.js'
import '../register.js'

dialogCommandContract('Web', ({ kind, id, accept, extra }) => {
  const container = document.createElement('div')
  const element = document.createElement(`um-${kind}`) as UmDialogBase
  element.setAttribute('dialog-id', id)
  if (extra?.queue) element.queue = extra.queue
  element.toggleAttribute('non-modal', Boolean(extra?.nonModal))
  element.addEventListener('um-open-change', event => { if (!accept) event.preventDefault() })
  container.append(element)
  document.body.append(container)
  return { container, isOpen: () => element.open, flush: () => Promise.resolve(), destroy: () => element.remove() }
})
