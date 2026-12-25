import { afterEach, describe, expect, it, vi } from 'vitest'
import type { TreeItem, TreeOptions } from '../src/tree.js'

export interface TreeViewTestProps extends TreeOptions {
  label?: string
}
export interface TreeViewTestView {
  container: HTMLElement
  update: (props: Partial<TreeViewTestProps>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

export const treeItems: TreeItem[] = [
  { value: 'docs', label: 'Documents', children: [
    { value: 'reports', label: 'Reports', children: [{ value: 'annual', label: 'Annual report' }, { value: 'budget', label: 'Budget' }] },
    { value: 'notes', label: 'Notes', description: 'Shared with the team' },
  ] },
  { value: 'locked', label: 'Locked', disabled: true, children: [{ value: 'secret', label: 'Secret' }] },
  { value: 'music', label: 'Music', children: [{ value: 'song', label: 'Song' }] },
  { value: 'readme', label: 'Read me' },
]

/** Settled by the test, so loading and error states can be observed without timers. */
export function deferredChildren() {
  const calls: { item: TreeItem; signal: AbortSignal; resolve: (items: readonly TreeItem[]) => void; reject: (error: Error) => void }[] = []
  const loadChildren = (item: TreeItem, { signal }: { signal: AbortSignal }) =>
    new Promise<readonly TreeItem[]>((resolve, reject) => { calls.push({ item, signal, resolve, reject }) })
  return { calls, loadChildren }
}

/** Run the same user-visible contract against each adapter's actual renderer. */
export function treeViewContract(adapter: string, mount: (props: TreeViewTestProps) => Promise<TreeViewTestView>) {
  describe(`${adapter} TreeView runtime`, () => {
    let view: TreeViewTestView
    afterEach(async () => { await view?.destroy(); document.body.replaceChildren() })
    const setup = async (props: TreeViewTestProps = {}) => {
      view = await mount({ label: 'Files', items: treeItems, ...props })
      return view
    }
    const tree = () => view.container.querySelector<HTMLElement>('[role="tree"]')!
    const treeitems = () => [...view.container.querySelectorAll<HTMLElement>('[role="treeitem"]')]
    const row = (value: string, kind = 'item') => view.container.querySelector<HTMLElement>(`[data-tree-key="${kind}:${value}"]`)!
    const visible = () => treeitems().map(node => node.dataset.treeKey!.replace('item:', ''))
    const selected = () => treeitems().filter(node => node.getAttribute('aria-selected') === 'true').map(node => node.dataset.treeKey!.replace('item:', ''))
    const tabStops = () => treeitems().filter(node => node.tabIndex === 0).map(node => node.dataset.treeKey!.replace('item:', ''))
    const focused = () => (document.activeElement as HTMLElement).dataset.treeKey?.replace('item:', '')
    const status = () => view.container.querySelector('[role="status"]')!.textContent!.trim()
    const focus = async (value: string) => { row(value).focus(); await view.flush() }
    const click = async (node: Element, options: MouseEventInit = {}) => {
      node.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...options }))
      await view.flush()
    }
    const toggle = (value: string) => click(row(value).querySelector('[data-tree-toggle]')!)
    const press = async (key: string, options: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options })
      document.activeElement!.dispatchEvent(event)
      await view.flush()
      return event
    }

    it('names the tree and describes every visible item by level, position and set size', async () => {
      await setup({ defaultExpandedKeys: ['docs'], selectionMode: 'multiple' })
      expect(tree().getAttribute('aria-label')).toBe('Files')
      expect(tree().getAttribute('aria-multiselectable')).toBe('true')
      expect(visible()).toEqual(['docs', 'reports', 'notes', 'locked', 'music', 'readme'])
      const facts = (value: string) => ['aria-level', 'aria-posinset', 'aria-setsize', 'aria-expanded', 'aria-selected', 'aria-disabled'].map(name => row(value).getAttribute(name))
      expect(facts('docs')).toEqual(['1', '1', '4', 'true', 'false', null])
      expect(facts('reports')).toEqual(['2', '1', '2', 'false', 'false', null])
      expect(facts('notes')).toEqual(['2', '2', '2', null, 'false', null])
      expect(facts('locked')).toEqual(['1', '2', '4', 'false', null, 'true'])
      expect(row('reports').style.getPropertyValue('--tree-view-level')).toBe('2')
      expect(row('notes').querySelector('.tree-view-description')?.textContent).toBe('Shared with the team')
      expect(tabStops()).toEqual(['docs'])
      expect(tree().children).toHaveLength(6)
    })

    it('opens, enters, leaves and closes branches with the arrow keys', async () => {
      const change = vi.fn()
      await setup({ onExpandedChange: change })
      await focus('docs')
      expect((await press('ArrowRight')).defaultPrevented).toBe(true)
      expect(change).toHaveBeenLastCalledWith(['docs'])
      expect(focused()).toBe('docs')
      await press('ArrowRight')
      expect(focused()).toBe('reports')
      expect(tabStops()).toEqual(['reports'])
      await press('ArrowLeft')
      expect(focused()).toBe('docs')
      await press('ArrowLeft')
      expect(change).toHaveBeenLastCalledWith([])
      expect(visible()).toEqual(['docs', 'locked', 'music', 'readme'])
      expect(change).toHaveBeenCalledTimes(2)
    })

    it('mirrors the horizontal arrows in right-to-left text', async () => {
      await setup()
      view.container.style.direction = 'rtl'
      await focus('docs')
      await press('ArrowLeft')
      expect(row('docs').getAttribute('aria-expanded')).toBe('true')
      await press('ArrowRight')
      expect(row('docs').getAttribute('aria-expanded')).toBe('false')
    })

    it('moves through visible items, stops at the ends, and finds items by typing', async () => {
      await setup({ defaultExpandedKeys: ['docs'] })
      await focus('docs')
      await press('ArrowUp')
      expect(focused()).toBe('docs')
      await press('End')
      expect(focused()).toBe('readme')
      await press('ArrowDown')
      expect(focused()).toBe('readme')
      await press('Home')
      await press('n')
      expect(focused()).toBe('notes')
      await press('ArrowDown')
      // Disabled items stay reachable, so their state can be read out.
      expect(focused()).toBe('locked')
      expect((await press('ArrowDown', { ctrlKey: true })).defaultPrevented).toBe(false)
      expect(focused()).toBe('locked')
    })

    it('opens every sibling branch with the asterisk key', async () => {
      const change = vi.fn()
      await setup({ onExpandedChange: change })
      await focus('readme')
      await press('*')
      expect(change).toHaveBeenCalledExactlyOnceWith(['docs', 'music'])
      expect(visible()).toEqual(['docs', 'reports', 'notes', 'locked', 'music', 'song', 'readme'])
      expect(focused()).toBe('readme')
    })

    it('opens a branch and reports the action when nothing is selectable', async () => {
      const action = vi.fn()
      await setup({ onAction: action })
      await click(row('docs'))
      expect(row('docs').getAttribute('aria-expanded')).toBe('true')
      expect(row('docs').hasAttribute('aria-selected')).toBe(false)
      expect(focused()).toBe('docs')
      await press('Enter')
      expect(row('docs').getAttribute('aria-expanded')).toBe('false')
      await click(row('readme'))
      expect(action.mock.calls).toEqual([['docs'], ['docs'], ['readme']])
    })

    it('selects one item, and its disclosure control opens without selecting', async () => {
      const select = vi.fn(), action = vi.fn()
      await setup({ selectionMode: 'single', defaultSelectedKeys: ['readme'], onSelectionChange: select, onAction: action })
      expect(tabStops()).toEqual(['readme'])
      await toggle('docs')
      expect(visible()).toContain('reports')
      expect(select).not.toHaveBeenCalled()
      expect(action).not.toHaveBeenCalled()
      await click(row('notes'))
      expect(selected()).toEqual(['notes'])
      expect(select).toHaveBeenCalledExactlyOnceWith(['notes'])
      await focus('docs')
      await press(' ')
      expect(selected()).toEqual(['docs'])
      expect(row('docs').getAttribute('aria-expanded')).toBe('true')
    })

    it('names the disclosure control when a press on the row selects instead of opening', async () => {
      const facts = (value: string) => {
        const control = row(value).querySelector('.tree-view-toggle')!
        return ['role', 'aria-label', 'aria-expanded', 'aria-hidden'].map(name => control.getAttribute(name))
      }
      const hidden = [null, null, null, 'true']
      await setup({ defaultExpandedKeys: ['docs'] })
      expect(facts('docs')).toEqual(hidden)
      await view.update({ selectionMode: 'single' })
      expect(facts('docs')).toEqual(['button', 'Documents', 'true', null])
      expect(facts('notes')).toEqual(hidden)
      expect(facts('locked')).toEqual(hidden)
      // Otherwise the row's own name would repeat the control's.
      expect(row('docs').getAttribute('aria-label')).toBe('Documents')
      expect(row('notes').hasAttribute('aria-label')).toBe(false)
      await toggle('docs')
      expect(facts('docs')).toEqual(['button', 'Documents', 'false', null])
      expect(tabStops()).toEqual(['docs'])
    })

    it('keeps a collapsed selection and leaves hidden items out of ranges and select-all', async () => {
      const select = vi.fn()
      await setup({ selectionMode: 'multiple', defaultExpandedKeys: ['docs'], defaultSelectedKeys: ['notes'], onSelectionChange: select })
      await toggle('docs')
      expect(tabStops()).toEqual(['docs'])
      await click(row('docs'))
      await click(row('music'), { shiftKey: true })
      expect(select.mock.lastCall![0]).toHaveLength(3)
      expect(new Set(select.mock.lastCall![0])).toEqual(new Set(['notes', 'docs', 'music']))
      await press('a', { ctrlKey: true })
      expect(new Set(select.mock.lastCall![0])).toEqual(new Set(['notes', 'docs', 'music', 'readme']))
      await toggle('docs')
      expect(selected()).toEqual(['docs', 'notes', 'music', 'readme'])
    })

    it('extends and shrinks a range with Shift and the arrow keys', async () => {
      await setup({ selectionMode: 'multiple' })
      await focus('music')
      await press('ArrowDown', { shiftKey: true })
      expect(selected()).toEqual(['music', 'readme'])
      await press('ArrowUp', { shiftKey: true })
      expect(selected()).toEqual(['music'])
    })

    it('does not select, open or activate disabled items', async () => {
      const change = vi.fn(), select = vi.fn(), action = vi.fn()
      await setup({ selectionMode: 'multiple', disabledKeys: ['readme'], onExpandedChange: change, onSelectionChange: select, onAction: action })
      await click(row('readme'))
      await toggle('locked')
      await focus('locked')
      await press('Enter')
      await press('ArrowRight')
      for (const callback of [change, select, action]) expect(callback).not.toHaveBeenCalled()
      await view.update({ disabled: true })
      expect(tree().getAttribute('aria-disabled')).toBe('true')
      expect(tabStops()).toEqual([])
      await click(row('music'))
      await toggle('music')
      for (const callback of [change, select, action]) expect(callback).not.toHaveBeenCalled()
    })

    it('uses the current callbacks and items without losing the open branches', async () => {
      const first = vi.fn(), second = vi.fn()
      await setup({ onAction: first })
      await toggle('docs')
      await view.update({ onAction: second, items: [{ value: 'inbox', label: 'Inbox' }, ...treeItems] })
      expect(visible()).toEqual(['inbox', 'docs', 'reports', 'notes', 'locked', 'music', 'readme'])
      await click(row('inbox'))
      expect(first).not.toHaveBeenCalled()
      expect(second).toHaveBeenCalledExactlyOnceWith('inbox')
    })

    it('moves focus to the nearest item left when the focused one is removed', async () => {
      await setup({ defaultExpandedKeys: ['docs', 'reports'] })
      await focus('budget')
      await view.update({ items: [{ ...treeItems[0]!, children: [{ value: 'notes', label: 'Notes' }] }, ...treeItems.slice(1)] })
      expect(focused()).toBe('docs')
      expect(tabStops()).toEqual(['docs'])
    })

    it('loads a branch once, announces it, and keeps the result', async () => {
      const { calls, loadChildren } = deferredChildren()
      await setup({ items: [{ value: 'remote', label: 'Remote', hasChildren: true }], loadChildren })
      expect(row('remote').getAttribute('aria-expanded')).toBe('false')
      expect(calls).toHaveLength(0)
      await focus('remote')
      await press('ArrowRight')
      expect(calls.map(call => call.item.value)).toEqual(['remote'])
      expect(row('remote').getAttribute('aria-busy')).toBe('true')
      expect(row('remote', 'loading').textContent).toContain('Loading…')
      expect(treeitems()).toHaveLength(1)
      expect(status()).toBe('Remote: Loading…')
      calls[0]!.resolve([{ value: 'file', label: 'File' }])
      await view.flush()
      expect(visible()).toEqual(['remote', 'file'])
      expect(row('remote').hasAttribute('aria-busy')).toBe(false)
      expect(status()).toBe('Remote: Loaded')
      expect(focused()).toBe('remote')
      await toggle('remote')
      await toggle('remote')
      expect(visible()).toEqual(['remote', 'file'])
      expect(calls).toHaveLength(1)
    })

    it('shows a failed load as an item that retries, then a branch with no children as a leaf', async () => {
      const { calls, loadChildren } = deferredChildren()
      await setup({ items: [{ value: 'remote', label: 'Remote', hasChildren: true }], loadChildren, errorContent: 'Failed. Retry' })
      await toggle('remote')
      calls[0]!.reject(new Error('offline'))
      await view.flush()
      expect(row('remote', 'error').getAttribute('aria-level')).toBe('2')
      expect(status()).toBe('Remote: Failed. Retry')
      await press('ArrowDown')
      expect(focused()).toBe('error:remote')
      await press('Enter')
      expect(calls).toHaveLength(2)
      expect(focused()).toBe('remote')
      calls[1]!.resolve([])
      await view.flush()
      expect(visible()).toEqual(['remote'])
      expect(row('remote').hasAttribute('aria-expanded')).toBe(false)
      expect(status()).toBe('Remote: No items')
    })

    it('loads a branch that is open from the start', async () => {
      const { calls, loadChildren } = deferredChildren()
      await setup({ items: [{ value: 'remote', label: 'Remote', hasChildren: true }], defaultExpandedKeys: ['remote'], loadChildren })
      await view.flush()
      // React StrictMode mounts twice, which aborts the first request.
      expect(calls.filter(call => !call.signal.aborted)).toHaveLength(1)
      expect(status()).toBe('Remote: Loading…')
      await view.destroy()
      expect(calls.every(call => call.signal.aborted)).toBe(true)
    })

    it('announces every branch that starts loading together', async () => {
      const { calls, loadChildren } = deferredChildren()
      await setup({ items: ['One', 'Two'].map(label => ({ value: label, label, hasChildren: true })), loadChildren })
      await focus('One')
      await press('*')
      expect(calls).toHaveLength(2)
      expect(status()).toBe('One: Loading… Two: Loading…')
      calls[0]!.reject(new Error('offline'))
      calls[1]!.resolve([{ value: 'file', label: 'File' }])
      await view.flush()
      expect(status()).toContain('Two: Loaded')
      expect(row('One', 'error')).not.toBeNull()
    })

    it('announces children that the owner supplies', async () => {
      const remote = { value: 'remote', label: 'Remote', hasChildren: true }
      await setup({ items: [remote] })
      await toggle('remote')
      expect(status()).toBe('Remote: Loading…')
      await view.update({ items: [{ ...remote, children: [{ value: 'file', label: 'File' }] }] })
      await view.flush()
      expect(visible()).toEqual(['remote', 'file'])
      expect(status()).toBe('Remote: Loaded')
    })

    it('keeps focus on an item that moves', async () => {
      await setup()
      await focus('readme')
      await view.update({ items: [...treeItems].reverse() })
      expect(visible()).toEqual(['readme', 'music', 'locked', 'docs'])
      expect(focused()).toBe('readme')
    })

    it('moves focus to the empty message, and announces it, when the last item is removed', async () => {
      await setup({ items: [treeItems[3]!] })
      await focus('readme')
      await view.update({ items: [] })
      await view.flush()
      expect(document.activeElement).toBe(view.container.querySelector('.tree-view-empty'))
      expect(status()).toBe('No items')
    })

    it('stops pending loads when it is removed', async () => {
      const { calls, loadChildren } = deferredChildren()
      await setup({ items: [{ value: 'remote', label: 'Remote', hasChildren: true }], loadChildren })
      await toggle('remote')
      expect(calls[0]!.signal.aborted).toBe(false)
      await view.destroy()
      expect(calls[0]!.signal.aborted).toBe(true)
    })

    it('shows a message instead of an empty tree', async () => {
      await setup({ items: [], emptyContent: 'No files' })
      expect(tree().hidden).toBe(true)
      const empty = view.container.querySelector<HTMLElement>('.tree-view-empty')!
      expect(empty.textContent?.trim()).toBe('No files')
      expect(empty.hidden).toBe(false)
      await view.update({ items: treeItems })
      expect(tree().hidden).toBe(false)
      expect(empty.hidden).toBe(true)
    })
  })
}

/** Web Components accept programmatic values instead of owner-controlled props, so they skip this part. */
export function controlledTreeViewContract(adapter: string, mount: (props: TreeViewTestProps) => Promise<TreeViewTestView>) {
  describe(`${adapter} controlled TreeView`, () => {
    let view: TreeViewTestView
    afterEach(async () => { await view?.destroy(); document.body.replaceChildren() })
    const row = (value: string) => view.container.querySelector<HTMLElement>(`[data-tree-key="item:${value}"]`)

    it('requests expansion and selection, and waits for the owner', async () => {
      const expand = vi.fn(), select = vi.fn()
      view = await mount({
        label: 'Files', items: treeItems, selectionMode: 'single', expandedKeys: [], selectedKeys: ['readme'],
        onExpandedChange: expand, onSelectionChange: select,
      })
      row('docs')!.querySelector<HTMLElement>('[data-tree-toggle]')!.click()
      row('music')!.click()
      await view.flush()
      expect(expand).toHaveBeenCalledExactlyOnceWith(['docs'])
      expect(select).toHaveBeenCalledExactlyOnceWith(['music'])
      expect(row('notes')).toBeNull()
      expect(row('readme')!.getAttribute('aria-selected')).toBe('true')
      await view.update({ expandedKeys: ['docs'], selectedKeys: ['notes'] })
      expect(row('notes')!.getAttribute('aria-selected')).toBe('true')
      expect(row('readme')!.getAttribute('aria-selected')).toBe('false')
      expect(expand).toHaveBeenCalledOnce()
      expect(select).toHaveBeenCalledOnce()
    })

    it('loads a branch that the owner opens', async () => {
      const { calls, loadChildren } = deferredChildren()
      view = await mount({ items: [{ value: 'remote', label: 'Remote', hasChildren: true }], expandedKeys: [], loadChildren })
      expect(calls).toHaveLength(0)
      await view.update({ expandedKeys: ['remote'] })
      expect(calls).toHaveLength(1)
      calls[0]!.resolve([{ value: 'file', label: 'File' }])
      await view.flush()
      expect(row('file')).not.toBeNull()
    })
  })
}
