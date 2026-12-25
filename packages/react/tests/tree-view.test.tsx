import { act, StrictMode, startTransition, Suspense, use } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { controlledTreeViewContract, treeItems, treeViewContract } from '../../core/test-support/tree-view-contract.js'
import type { TreeViewTestProps } from '../../core/test-support/tree-view-contract.js'
import { TreeView } from '../src/tree-view.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try { await act(fn) } finally { delete testGlobal.IS_REACT_ACT_ENVIRONMENT }
}

const mount = async (initial: TreeViewTestProps) => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let current = initial
  const draw = () => runAct(() => { root.render(<StrictMode><TreeView {...current} /></StrictMode>) })
  await draw()
  return {
    container,
    flush: () => runAct(async () => { await Promise.resolve() }),
    update: async (next: Partial<TreeViewTestProps>) => { current = { ...current, ...next }; await draw() },
    destroy: () => runAct(() => { root.unmount() }),
  }
}
treeViewContract('React', mount)
controlledTreeViewContract('React', mount)

afterEach(() => document.body.replaceChildren())

it('renders the complete tree on the server without loading, and forwards root props and custom content', async () => {
  const loadChildren = vi.fn()
  const html = renderToString(
    <TreeView
      id="files" className="wide" aria-labelledby="heading" items={[...treeItems, { value: 'remote', label: 'Remote', hasChildren: true }]}
      defaultExpandedKeys={['docs', 'remote']} loadChildren={loadChildren}
      renderItem={(item, { level }) => <strong>{`${item.label} ${level}`}</strong>}
    />,
  )
  expect(loadChildren).not.toHaveBeenCalled()
  const host = document.createElement('div')
  host.innerHTML = html
  expect(host.firstElementChild!.id).toBe('files')
  expect(host.firstElementChild!.className).toBe('tree-view wide')
  expect(host.querySelector('[role="tree"]')!.getAttribute('aria-labelledby')).toBe('heading')
  expect(host.querySelector('[data-tree-key="item:reports"] strong')!.textContent).toBe('Reports 2')
  expect(host.querySelectorAll('[tabindex="0"]')).toHaveLength(1)
  expect(host.querySelector('[data-kind="loading"]')).not.toBeNull()
})

it('keeps answering for the visible items while a transition is suspended', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const action = vi.fn()
  const never = new Promise<void>(() => {})
  const Wait = ({ waiting }: { waiting: boolean }) => { if (waiting) use(never); return null }
  const draw = (items: typeof treeItems, waiting: boolean) => (
    <Suspense><TreeView items={items} onAction={action} /><Wait waiting={waiting} /></Suspense>
  )
  await runAct(() => { root.render(draw(treeItems, false)) })
  await runAct(() => { startTransition(() => { root.render(draw([{ value: 'other', label: 'Other' }], true)) }) })
  await runAct(() => { container.querySelector<HTMLElement>('[data-tree-key="item:readme"]')!.click() })
  expect(action).toHaveBeenCalledExactlyOnceWith('readme')
  await runAct(() => { root.unmount() })
})
