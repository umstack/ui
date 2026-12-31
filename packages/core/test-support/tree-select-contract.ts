import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TreeSelectOptions } from '../src/tree-select.js'
import type { TreeItem } from '../src/tree.js'

export interface TreeSelectContractProps extends Omit<TreeSelectOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onSelectionChange?: (keys: string[]) => void
}

export interface TreeSelectHarness {
  /** Replace all component props on the mounted instance. */
  update(props: TreeSelectContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

export const facultyItems: TreeItem[] = [
  { value: 'science', label: 'Science', children: [
    { value: 'math', label: 'Mathematics', children: [{ value: 'm-1', label: 'Group M-1' }, { value: 'm-2', label: 'Group M-2' }] },
    { value: 'physics', label: 'Physics', children: [{ value: 'p-1', label: 'Group P-1' }] },
  ] },
  { value: 'arts', label: 'Arts', children: [
    { value: 'music', label: 'Music' },
    { value: 'theatre', label: 'Theatre', disabled: true },
  ] },
  { value: 'guests', label: 'Guests' },
]

/** jsdom has no popovers. Covers `popovertarget`, the toggle events, and the focus return of the browser. */
function installPopover() {
  const prototype = HTMLElement.prototype as HTMLElement & Record<string, unknown>
  const open = new Set<HTMLElement>()
  const toggle = (node: HTMLElement, next: boolean) => {
    if (open.has(node) === next) return
    const state = { newState: next ? 'open' : 'closed', oldState: next ? 'closed' : 'open' }
    node.dispatchEvent(Object.assign(new Event('beforetoggle'), state))
    if (next) open.add(node)
    else open.delete(node)
    // Its default stylesheet hides every popover, and hidden elements cannot take focus.
    node.style.display = next ? 'block' : ''
    if (!next && node.contains(document.activeElement)) document.querySelector<HTMLElement>(`[popovertarget="${node.id}"]`)?.focus()
    void Promise.resolve().then(() => node.dispatchEvent(Object.assign(new Event('toggle'), state)))
  }
  prototype.showPopover = function (this: HTMLElement) { toggle(this, true) }
  prototype.hidePopover = function (this: HTMLElement) { toggle(this, false) }
  const click = (event: Event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('button[popovertarget]')
    const popup = button && !button.disabled && document.getElementById(button.getAttribute('popovertarget')!)
    if (popup && !event.defaultPrevented) toggle(popup, !open.has(popup))
  }
  document.addEventListener('click', click)
  return () => {
    document.removeEventListener('click', click)
    Reflect.deleteProperty(prototype, 'showPopover')
    Reflect.deleteProperty(prototype, 'hidePopover')
  }
}

/** Mount TreeSelect inside a native form in `host`. Web Components have no controlled mode. */
export function treeSelectContract(
  adapter: string,
  mount: (host: HTMLElement, props: TreeSelectContractProps) => TreeSelectHarness | Promise<TreeSelectHarness>,
  { controlled = true } = {},
) {
  describe(`${adapter} TreeSelect`, () => {
    let host: HTMLElement
    let app: TreeSelectHarness | undefined
    let removePopover: () => void
    const base: TreeSelectContractProps = { label: 'Groups', name: 'groups', items: facultyItems }
    const settle = async () => {
      await app!.flush()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
      await app!.flush()
    }
    const start = async (props: TreeSelectContractProps = {}) => {
      app = await mount(host, { ...base, ...props })
      await settle()
    }
    const update = async (props: TreeSelectContractProps) => { await app!.update({ ...base, ...props }); await settle() }
    const form = () => host.querySelector('form')!
    const part = <T extends HTMLElement = HTMLElement>(name: string) => host.querySelector<T>(`.tree-select-${name}`)!
    const text = () => part('value').textContent!.trim()
    const row = (value: string, kind = 'item') => host.querySelector<HTMLElement>(`[data-tree-key="${kind}:${value}"]`)!
    const rows = () => [...host.querySelectorAll<HTMLElement>('[role="treeitem"]')].map(node => node.dataset.treeKey!.replace('item:', ''))
    const submitted = () => new FormData(form()).getAll('groups')
    const checks = (...values: string[]) => values.map(value => row(value).getAttribute('aria-checked'))
    const click = async (node: Element, options: MouseEventInit = {}) => {
      node.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...options }))
      await settle()
    }
    const toggle = (value: string) => click(row(value).querySelector('[data-tree-toggle]')!)
    const open = () => click(part('trigger'))
    const press = async (key: string, options: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options })
      document.activeElement!.dispatchEvent(event)
      await settle()
      return event
    }
    const search = async (query: string) => {
      part<HTMLInputElement>('search').value = query
      part('search').dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
    }
    const described = () => (part('trigger').getAttribute('aria-describedby') ?? '').split(' ').map(id => document.getElementById(id)?.textContent?.trim())

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      removePopover = installPopover()
      host = document.createElement('div')
      document.body.append(host)
    })
    afterEach(async () => {
      await app?.destroy()
      app = undefined
      removePopover()
      document.body.replaceChildren()
      vi.useRealTimers()
    })

    it('names the trigger, the popup and the tree, and opens at the chosen item', async () => {
      await start({ description: 'Who sees the course', defaultSelectedKeys: ['m-2'], required: true })
      const trigger = part('trigger')
      const name = (node: Element) => document.getElementById(node.getAttribute('aria-labelledby')!)?.textContent?.trim()
      expect(['role', 'aria-haspopup', 'aria-expanded', 'aria-required'].map(attribute => trigger.getAttribute(attribute)))
        .toEqual(['combobox', 'dialog', 'false', 'true'])
      expect([trigger, part('popover'), host.querySelector('[role="tree"]')!].map(name)).toEqual(['Groups', 'Groups', 'Groups'])
      expect(described()).toEqual(['Who sees the course'])
      expect([text(), rows()]).toEqual(['Group M-2', []])
      await open()
      expect(trigger.getAttribute('aria-expanded')).toBe('true')
      expect(rows()).toEqual(['science', 'math', 'm-1', 'm-2', 'physics', 'arts', 'guests'])
      expect(row('m-2').getAttribute('aria-selected')).toBe('true')
      expect(document.activeElement).toBe(row('m-2'))
    })

    it('chooses one item, closes, and returns focus', async () => {
      const values: unknown[] = []
      await start({ onSelectionChange: keys => values.push([keys, submitted()]) })
      expect([text(), submitted()]).toEqual(['Choose…', ['']])
      part('trigger').focus()
      expect((await press('ArrowDown')).defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(row('science'))
      await press('ArrowRight')
      expect(rows()).toContain('math')
      await press('ArrowDown')
      await press('Enter')
      expect([text(), submitted(), rows()]).toEqual(['Mathematics', ['math'], []])
      expect(document.activeElement).toBe(part('trigger'))
      expect(part('trigger').getAttribute('aria-expanded')).toBe('false')
      // Choosing the same item again only closes.
      await open()
      await click(row('math'))
      expect([text(), rows()]).toEqual(['Mathematics', []])
      // Native form values are ready before the callback runs.
      expect(values).toEqual([[['math'], ['math']]])
    })

    it('ticks everything inside a parent and submits the highest full items', async () => {
      const onSelectionChange = vi.fn()
      await start({ selectionMode: 'multiple', onSelectionChange, defaultExpandedKeys: ['science', 'math', 'physics'] })
      expect(submitted()).toEqual([])
      await open()
      await click(row('math'))
      expect(checks('science', 'math', 'm-1', 'm-2', 'physics')).toEqual(['mixed', 'true', 'true', 'true', 'false'])
      expect(row('math').hasAttribute('aria-selected')).toBe(false)
      expect([text(), submitted()]).toEqual(['Mathematics', ['math']])
      await click(row('p-1'))
      expect(checks('science', 'physics')).toEqual(['true', 'true'])
      expect(submitted()).toEqual(['science'])
      await click(row('m-1'))
      expect(checks('science', 'math', 'm-1', 'm-2')).toEqual(['mixed', 'mixed', 'false', 'true'])
      expect(submitted()).toEqual(['m-2', 'physics'])
      // A partly ticked parent becomes full, and only then empty.
      await click(row('science'))
      await click(row('science'))
      expect(onSelectionChange.mock.calls.map(([keys]) => keys))
        .toEqual([['math'], ['science'], ['m-2', 'physics'], ['science'], []])
      expect(rows()).toContain('m-1')
    })

    it('leaves disabled items as they are when their parent is ticked', async () => {
      await start({ selectionMode: 'multiple', defaultExpandedKeys: ['arts'] })
      await open()
      await click(row('arts'))
      expect([checks('arts', 'music', 'theatre'), submitted()]).toEqual([['mixed', 'true', 'false'], ['music']])
      await click(row('theatre'))
      expect(submitted()).toEqual(['music'])
      await click(row('arts'))
      expect(submitted()).toEqual([])
    })

    it('ticks each item on its own when selection is independent', async () => {
      await start({ selectionMode: 'multiple', independentSelection: true, defaultSelectedKeys: ['math'], defaultExpandedKeys: ['math'] })
      await open()
      expect(checks('science', 'math', 'm-1')).toEqual(['false', 'true', 'false'])
      await click(row('m-1'))
      expect([submitted(), checks('science', 'math', 'm-1', 'm-2')]).toEqual([['math', 'm-1'], ['false', 'true', 'true', 'false']])
    })

    it('keeps the parents of a match visible and restores the tree afterwards', async () => {
      await start({ searchable: true, selectionMode: 'multiple', labels: { matches: count => `Знайдено: ${count}`, noMatches: 'Немає збігів' } })
      await open()
      expect(document.activeElement).toBe(part('search'))
      await search('group m')
      expect(rows()).toEqual(['science', 'math', 'm-1', 'm-2'])
      expect(row('math').getAttribute('aria-setsize')).toBe('1')
      const statuses = () => [...host.querySelectorAll('[role="status"]')].map(node => node.textContent!.trim()).filter(Boolean)
      expect(statuses()).toEqual(['Знайдено: 2'])
      // Enter goes to the first match and does not submit the form.
      expect((await press('Enter')).defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(row('m-1'))
      await press('a', { ctrlKey: true })
      expect(submitted()).toEqual(['math'])
      await search('nothing')
      expect(rows()).toEqual([])
      const empty = host.querySelector<HTMLElement>('.tree-view-empty')!
      expect([empty.hidden, empty.textContent!.trim(), statuses()]).toEqual([false, 'Немає збігів', ['Немає збігів']])
      await search('')
      expect(rows()).toEqual(['science', 'arts', 'guests'])
      // A match shows what is inside it.
      await search('physics')
      await toggle('physics')
      expect(rows()).toEqual(['science', 'physics', 'p-1'])
      part('popover').hidePopover()
      await settle()
      await open()
      expect([part<HTMLInputElement>('search').value, rows()]).toEqual(['', ['science', 'math', 'physics', 'arts', 'guests']])
    })

    it('loads a branch when it opens, and a ticked one covers what arrives', async () => {
      const calls: { item: TreeItem; resolve: (items: readonly TreeItem[]) => void; reject: (error: Error) => void }[] = []
      const items: TreeItem[] = [{ value: 'law', label: 'Law', hasChildren: true }]
      await start({
        items, selectionMode: 'multiple', defaultSelectedKeys: ['l-9'], valueLabels: { 'l-9': 'Group L-9' }, defaultExpandedKeys: ['law'],
        loadChildren: item => new Promise((resolve, reject) => { calls.push({ item, resolve, reject }) }),
      })
      // A closed popup asks for nothing.
      expect([calls.length, text(), submitted()]).toEqual([0, 'Group L-9', ['l-9']])
      await open()
      expect(calls.map(call => call.item.value)).toEqual(['law'])
      calls[0]!.reject(new Error('offline'))
      await settle()
      await click(row('law', 'error'))
      await click(row('law'))
      expect(submitted()).toEqual(['law', 'l-9'])
      calls[1]!.resolve([{ value: 'l-1', label: 'Group L-1' }, { value: 'l-9', label: 'Group L-9' }])
      await settle()
      expect([checks('law', 'l-1', 'l-9'), submitted(), text()]).toEqual([['true', 'true', 'true'], ['law'], 'Law'])
    })

    it('clears the choice and keeps focus on the field', async () => {
      const onSelectionChange = vi.fn()
      await start({ clearable: true, defaultSelectedKeys: ['guests'], onSelectionChange })
      await click(part('clear'))
      expect([text(), submitted(), part('clear')]).toEqual(['Choose…', [''], null])
      expect(document.activeElement).toBe(part('trigger'))
      expect(onSelectionChange).toHaveBeenCalledExactlyOnceWith([])
    })

    it('requires a choice and shows the message after a rejected submission', async () => {
      await start({ required: true })
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect([described(), part('trigger').getAttribute('aria-invalid')]).toEqual([['Choose an item.'], 'true'])
      part('native').focus()
      expect(document.activeElement).toBe(part('trigger'))
      await open()
      await click(row('guests'))
      expect([form().checkValidity(), part('error').hidden, submitted()]).toEqual([true, true, ['guests']])
    })

    it('restores the default on reset without a change callback and respects a cancelled reset', async () => {
      const onSelectionChange = vi.fn()
      await start({ selectionMode: 'multiple', defaultSelectedKeys: ['math', 'guests'], onSelectionChange })
      await open()
      await click(row('guests'))
      expect(submitted()).toEqual(['math'])
      const cancel = (event: Event) => event.preventDefault()
      form().addEventListener('reset', cancel)
      form().reset()
      await settle()
      expect(submitted()).toEqual(['math'])
      form().removeEventListener('reset', cancel)
      form().reset()
      await settle()
      expect([submitted(), text()]).toEqual([['math', 'guests'], 'Mathematics, Guests'])
      expect(onSelectionChange).toHaveBeenCalledOnce()
    })

    it('does not open a disabled or read-only field, and submits only the read-only one', async () => {
      const props = { defaultSelectedKeys: ['guests'], clearable: true, required: true }
      await start({ ...props, disabled: true })
      await open()
      expect([rows(), submitted(), part('clear')]).toEqual([[], [], null])
      await update({ ...props, readOnly: true })
      part('trigger').focus()
      await press('ArrowDown')
      await open()
      expect([rows(), submitted(), part('clear'), part('trigger').getAttribute('aria-readonly')]).toEqual([[], ['guests'], null, 'true'])
      await update(props)
      await open()
      expect(rows()).toEqual(['science', 'arts', 'guests'])
    })

    it('uses ARIA validation in a novalidate form and shows the application error', async () => {
      await start({ required: true })
      form().noValidate = true
      await settle()
      expect([part<HTMLSelectElement>('native').required, form().checkValidity(), described()]).toEqual([false, true, ['Choose an item.']])
      await update({ required: true, errorMessage: 'Групу закрито' })
      expect(described()).toEqual(['Групу закрито'])
    })

    it.runIf(controlled)('waits for the owner to accept a choice', async () => {
      const onSelectionChange = vi.fn()
      const props: TreeSelectContractProps = { selectionMode: 'multiple', selectedKeys: ['guests'], onSelectionChange }
      await start(props)
      await open()
      await click(row('arts'))
      expect(onSelectionChange).toHaveBeenCalledExactlyOnceWith(['music', 'guests'])
      expect([submitted(), checks('arts', 'guests')]).toEqual([['guests'], ['false', 'true']])
      await update({ ...props, selectedKeys: ['m-1', 'm-2'] })
      // The owner's keys are shown and submitted in their short form.
      expect([submitted(), text(), checks('science', 'guests')]).toEqual([['math'], 'Mathematics', ['mixed', 'false']])
    })

    it('announces the first and the last number of matches while the user types quickly', async () => {
      await start({ searchable: true })
      await open()
      const status = () => [...host.querySelectorAll('[role="status"]')].map(node => node.textContent!.trim()).filter(Boolean).join()
      await search('m')
      const first = status()
      expect(first).toMatch(/match/)
      await search('m-')
      await search('m-1')
      expect([rows().includes('m-1'), rows().includes('m-2'), status()]).toEqual([true, false, first])
      await vi.advanceTimersByTimeAsync(1000)
      await settle()
      expect(status()).toBe('1 match')
    })
  })
}
