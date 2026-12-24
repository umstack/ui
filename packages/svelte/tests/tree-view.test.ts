import { flushSync, mount as mountSvelte, tick, unmount } from 'svelte'
import { afterEach, expect, it } from 'vitest'
import { controlledTreeViewContract, treeViewContract } from '../../core/test-support/tree-view-contract.js'
import type { TreeViewTestProps } from '../../core/test-support/tree-view-contract.js'
import Harness from './TreeViewHarness.svelte'

const flush = async () => { for (let i = 0; i < 3; i++) { flushSync(); await tick() } }
const mount = async (initial: TreeViewTestProps) => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mountSvelte(Harness, { target: container, props: { initial } })
  let mounted = true
  await flush()
  return {
    container, flush,
    update: async (next: Partial<TreeViewTestProps>) => { app.update(next); await flush() },
    destroy: async () => { if (mounted) { mounted = false; await unmount(app) } },
  }
}
treeViewContract('Svelte', mount)
controlledTreeViewContract('Svelte', mount)

const cleanup: (() => Promise<void>)[] = []
afterEach(async () => { for (const fn of cleanup.splice(0)) await fn(); document.body.replaceChildren() })
it('supports bind, in-place item edits, and a custom item snippet', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mountSvelte(Harness, { target: container, props: { bound: true } })
  cleanup.push(() => unmount(app))
  await flush()
  container.querySelector<HTMLElement>('[data-tree-toggle]')!.click()
  await flush()
  app.edit()
  await flush()
  expect([...container.querySelectorAll('strong')].map(node => node.textContent)).toEqual(['A 1', 'Renamed 2', 'C 2'])
  container.querySelector<HTMLElement>('[data-tree-key="item:c"]')!.click()
  await flush()
  expect(container.querySelector('output')!.textContent).toBe('a|c')
  expect(container.querySelector('.tree-view')!.className).toBe('tree-view wide')
})
