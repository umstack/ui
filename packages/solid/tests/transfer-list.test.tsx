import { createSignal, createStore, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { expect, it, vi } from 'vitest'
import { transferListContract } from '../../core/test-support/transfer-list-contract.js'
import { TransferList } from '../src/transfer-list.js'

transferListContract('Solid', (host, initial) => {
  const [props, setProps] = createSignal({ ...initial })
  const destroy = render(() => <form><TransferList {...props()} /></form>, host)
  const settle = async () => {
    flush()
    await Promise.resolve()
    flush()
  }
  return {
    update: async next => {
      setProps(() => ({ ...next }))
      await settle()
    },
    flush: settle,
    destroy,
  }
})

it('does not move a selected item that is disabled in place', () => {
  const change = vi.fn()
  const [items, setItems] = createStore([{ value: 'anna', label: 'Anna', disabled: false }, { value: 'emil', label: 'Emil', disabled: false }])
  const host = document.createElement('div')
  document.body.append(host)
  const destroy = render(() => <TransferList items={items} onValueChange={change} />, host)
  flush()
  host.querySelector<HTMLElement>('[role="option"]')!.click()
  flush()
  setItems(draft => { draft[0]!.disabled = true })
  flush()
  expect(host.querySelector('[role="option"]')!.getAttribute('aria-selected')).not.toBe('true')
  host.querySelector<HTMLElement>('[data-transfer-action="add"]')!.click()
  flush()
  expect(change).not.toHaveBeenCalled()
  destroy()
  host.remove()
})
