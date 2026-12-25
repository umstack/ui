import { flushSync, mount, tick, unmount } from 'svelte'
import { afterEach, expect, it } from 'vitest'
import { kanbanContract } from '../../core/test-support/kanban-contract.js'
import Harness from './KanbanHarness.svelte'

const flush = async () => { for (let i = 0; i < 4; i++) { flushSync(); await tick() } }

kanbanContract('Svelte', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(Harness, { target: container, props: { initial } })
  await flush()
  return {
    container,
    set: next => { app.update(next) },
    act: async interaction => { interaction(); await flush() },
    destroy: () => unmount(app),
  }
})

const cleanup: (() => Promise<void>)[] = []
afterEach(async () => { for (const fn of cleanup.splice(0)) await fn(); document.body.replaceChildren() })
it('forwards attributes, follows in-place edits, and renders the card snippet', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(Harness, { target: container, props: { custom: true } })
  cleanup.push(() => unmount(app))
  await flush()
  app.edit()
  await flush()
  expect(container.querySelector('#work')!.className).toBe('kanban wide')
  expect([...container.querySelectorAll('strong')].map(({ textContent }) => textContent)).toEqual(['X', 'Y'])
})
