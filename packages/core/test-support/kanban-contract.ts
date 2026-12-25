import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { moveKanbanCard } from '../src/kanban.js'
import type { KanbanColumn, KanbanMove, KanbanMoveEvent, KanbanOptions } from '../src/kanban.js'

export interface KanbanTestProps extends KanbanOptions {
  label?: string
}
export interface KanbanTestView {
  container: HTMLElement
  /** Change the owner's props without waiting, the way an event handler does. */
  set: (props: Partial<KanbanTestProps>) => void
  /** Run an interaction and wait until the renderer is idle. */
  act: (interaction: () => void) => Promise<void>
  destroy: () => void | Promise<void>
}

export const kanbanColumns: KanbanColumn[] = [
  { value: 'todo', label: 'To do', cards: [
    { value: 'write', label: 'Write', description: 'Two pages' }, { value: 'draw', label: 'Draw' }, { value: 'fixed', label: 'Fixed', disabled: true },
  ] },
  { value: 'review', label: 'Review', limit: 1, cards: [{ value: 'check', label: 'Check' }] },
  { value: 'done', label: 'Done', limit: 3, cards: [{ value: 'plan', label: 'Plan' }] },
  { value: 'later', label: 'Later', cards: [] },
]

/** Columns are 200px wide. Cards are 40px high and start below a 40px header. */
function mockLayout() {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const column = this.closest('[data-kanban-column]')
    if (!column) return new DOMRect(0, 0, 800, 400)
    const x = [...column.parentElement!.children].indexOf(column) * 200
    const card = this.closest('[data-kanban-card]')
    if (!card) return new DOMRect(x, 0, 200, 400)
    return new DOMRect(x, 40 + [...card.parentElement!.children].indexOf(card) * 40, 200, 40)
  })
}

/** jsdom keeps a popover hidden, and so unfocusable, because it has no `showPopover`. */
function mockPopover() {
  const toggle = (newState: 'open' | 'closed') => function (this: HTMLElement) {
    if ((this.style.display === 'block') === (newState === 'open')) return
    this.dispatchEvent(Object.assign(new Event('beforetoggle'), { newState }))
    this.style.display = newState === 'open' ? 'block' : ''
  }
  Object.defineProperties(HTMLElement.prototype, {
    showPopover: { configurable: true, value: toggle('open') },
    hidePopover: { configurable: true, value: toggle('closed') },
  })
  return () => { for (const name of ['showPopover', 'hidePopover']) Reflect.deleteProperty(HTMLElement.prototype, name) }
}

/** Run the same user-visible contract against each adapter's actual renderer. */
export function kanbanContract(adapter: string, mount: (props: KanbanTestProps) => Promise<KanbanTestView>) {
  describe(`${adapter} Kanban runtime`, () => {
    let view: KanbanTestView
    let columns: readonly KanbanColumn[]
    let restorePopover: () => void
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      restorePopover = mockPopover()
    })
    afterEach(async () => {
      await view?.destroy()
      restorePopover()
      vi.useRealTimers()
      vi.restoreAllMocks()
      document.body.replaceChildren()
    })

    const accept = (move: KanbanMove) => { columns = moveKanbanCard(columns, move); view.set({ columns }) }
    const setup = async (props: KanbanTestProps = {}) => {
      columns = props.columns ?? kanbanColumns
      const onMove = vi.fn<(move: KanbanMoveEvent) => void>(accept)
      view = await mount({ label: 'Course work', columns, onMove, ...props })
      return onMove
    }
    const node = (selector: string) => view.container.querySelector<HTMLElement>(selector)!
    const control = (card: string, kind = 'handle') => node(`[data-kanban-card="${card}"] [data-kanban-control="${kind}"]`)
    const cards = () => Object.fromEntries([...view.container.querySelectorAll<HTMLElement>('[data-kanban-column]')].map(column =>
      [column.dataset.kanbanColumn, [...column.querySelectorAll<HTMLElement>('[data-kanban-card]')].map(card => card.dataset.kanbanCard).join()]))
    const items = () => [...view.container.querySelectorAll<HTMLElement>('[role="menuitem"]')]
    const announced = () => {
      vi.advanceTimersByTime(100)
      const regions = [...document.querySelectorAll<HTMLElement>('[data-um-announcer]')]
      const text = regions.map(region => region.textContent).filter(Boolean).join(' | ')
      for (const region of regions) region.textContent = ''
      return text
    }
    const press = async (...keys: string[]) => {
      for (const key of keys) {
        await view.act(() => { document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })) })
      }
    }
    const focus = (element: HTMLElement) => view.act(() => { element.focus() })
    const click = (element: HTMLElement) => view.act(() => { element.click() })
    const pointer = (type: string, target: EventTarget, clientX: number, clientY: number, pointerType = 'mouse') => view.act(() => {
      target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, pointerType, clientX, clientY }))
    })

    it('shows columns as named lists with counts, limits and one tab stop', async () => {
      await setup()
      expect(node('.kanban').getAttribute('role')).toBe('group')
      expect(node('.kanban').getAttribute('aria-label')).toBe('Course work')
      expect([...view.container.querySelectorAll('[role="heading"][aria-level="3"]')].map(({ textContent }) => textContent)).toEqual(['To do', 'Review', 'Done', 'Later'])
      expect([...view.container.querySelectorAll('.kanban-count')].map(({ textContent }) => textContent)).toEqual(['3', '1/1', '1/3', '0'])
      expect(node('[data-kanban-column="review"] .kanban-hidden').textContent).toBe('1 card, limit 1')
      expect(node('[data-kanban-column="review"]').dataset.full).toBe('true')
      expect([...view.container.querySelectorAll<HTMLElement>('.kanban-empty')].map(({ hidden }) => hidden)).toEqual([true, true, true, false])
      expect(node('.kanban-description').textContent).toBe('Two pages')
      expect(control('write').getAttribute('aria-label')).toBe('Move Write')
      expect(control('write', 'menu').getAttribute('aria-label')).toBe('Move Write to…')
      expect([...view.container.querySelectorAll('[data-kanban-control][tabindex="0"]')]).toEqual([control('write'), control('write', 'menu')])
    })

    it('goes from card to card with the arrow keys and skips empty columns', async () => {
      const onMove = await setup()
      await focus(control('write'))
      await press('End')
      expect(document.activeElement).toBe(control('fixed'))
      expect(control('fixed').tabIndex).toBe(0)
      await press('ArrowRight', 'ArrowRight', 'ArrowRight')
      expect(document.activeElement).toBe(control('plan'))
      await press('ArrowLeft', 'ArrowLeft', 'ArrowDown')
      expect(document.activeElement).toBe(control('draw'))
      expect(onMove).not.toHaveBeenCalled()
    })

    it('moves a lifted card with the keyboard, says every step, and keeps focus on it', async () => {
      const onMove = await setup()
      await focus(control('write'))
      await press(' ')
      expect(announced()).toBe('Picked up Write. To do, position 1 of 3.')
      expect(node('[data-kanban-card="write"]').dataset.lifted).toBe('keyboard')
      await press('ArrowDown')
      expect(announced()).toBe('To do, position 2 of 3.')
      expect(node('[data-kanban-card="fixed"]').dataset.drop).toBe('before')
      await press('ArrowRight')
      expect(announced()).toBe('Review is full. Done, position 2 of 2.')
      expect(node('[data-kanban-card="plan"]').dataset.drop).toBe('after')
      await press('Home')
      expect(announced()).toBe('Done, position 1 of 2.')
      expect(cards().todo).toBe('write,draw,fixed')
      await press('Enter')
      expect(onMove).toHaveBeenCalledOnce()
      expect(onMove.mock.calls[0]![0]).toMatchObject({ card: 'write', from: 'todo', to: 'done', fromIndex: 0, index: 0 })
      expect(cards()).toEqual({ todo: 'draw,fixed', review: 'check', done: 'write,plan', later: '' })
      expect(announced()).toBe('Write moved to Done, position 1 of 2.')
      expect(document.activeElement).toBe(control('write'))
      expect(view.container.querySelector('[data-lifted], [data-drop], [data-over], [data-blocked]')).toBeNull()
    })

    it('reorders inside a column, and swaps left and right in right-to-left text', async () => {
      const onMove = await setup()
      view.container.style.direction = 'rtl'
      await focus(control('draw'))
      await press('Enter', 'ArrowDown')
      announced()
      await press('Enter')
      expect(onMove.mock.calls[0]![0]).toMatchObject({ from: 'todo', to: 'todo', fromIndex: 1, index: 2 })
      expect(cards().todo).toBe('write,fixed,draw')
      expect(announced()).toBe('Draw moved to To do, position 3 of 3.')
      await press('Enter', 'ArrowLeft', 'ArrowLeft', 'Enter')
      expect(cards()).toMatchObject({ todo: 'write,fixed', later: 'draw' })
    })

    it('cancels with Escape, and when focus leaves the lifted card', async () => {
      const onMove = await setup()
      await focus(control('write'))
      await press('Enter', 'ArrowDown', 'Escape')
      expect(announced()).toBe('Move cancelled. Write stays in To do.')
      expect(document.activeElement).toBe(control('write'))
      await press('Enter', 'ArrowDown')
      await focus(control('write', 'menu'))
      expect(announced()).toBe('Move cancelled. Write stays in To do.')
      expect(node('[data-kanban-card="write"]').dataset.lifted).toBeUndefined()
      expect(onMove).not.toHaveBeenCalled()
    })

    it('offers every move in a menu, and says which columns are full', async () => {
      await setup()
      await click(control('write', 'menu'))
      expect(control('write', 'menu').getAttribute('aria-expanded')).toBe('true')
      expect(node('[role="menu"]').getAttribute('aria-label')).toBe('Move Write to…')
      expect(items().map(item => [item.textContent!.trim(), item.getAttribute('aria-disabled')])).toEqual([
        ['Move up', 'true'], ['Move down', null], ['Move to ReviewFull', 'true'], ['Move to Done', null], ['Move to Later', null],
      ])
      expect(document.activeElement).toBe(items()[1])
      await press('End', 'ArrowDown', 'ArrowDown', 'ArrowDown')
      expect(document.activeElement).toBe(items()[2])
      await click(items()[2]!)
      expect(items()).toHaveLength(5)
      await press('Escape')
      expect(items()).toHaveLength(0)
      expect(document.activeElement).toBe(control('write', 'menu'))
      await click(control('write', 'menu'))
      await click(items()[3]!)
      expect(cards()).toMatchObject({ todo: 'draw,fixed', done: 'plan,write' })
      expect(document.activeElement).toBe(control('write', 'menu'))
      // A press outside closes the menu before the click arrives, also when it is on the menu button.
      await click(control('write', 'menu'))
      await pointer('pointerdown', control('write', 'menu'), 0, 0)
      await view.act(() => { node('[role="menu"]').hidePopover() })
      expect(items()).toHaveLength(0)
      await click(control('write', 'menu'))
      expect(control('write', 'menu').getAttribute('aria-expanded')).toBe('false')
      // A press without a key or a drag comes from assistive technology or a plain click.
      await click(control('draw'))
      expect(items()[0]!.textContent).toContain('Move up')
    })

    it('puts the card back when the owner leaves the data as it is', async () => {
      const onMove = vi.fn()
      await setup({ onMove })
      await focus(control('write'))
      await press('Enter', 'ArrowDown')
      announced()
      await press('Enter')
      expect(onMove).toHaveBeenCalledOnce()
      expect(cards().todo).toBe('write,draw,fixed')
      expect(announced()).toBe('Write was not moved. It is back in To do.')
      expect(document.activeElement).toBe(control('write'))
    })

    it('shows the card in its new place until a promise settles, then follows the data', async () => {
      const answers: { resolve: () => void; reject: (error: Error) => void }[] = []
      const moves: KanbanMove[] = []
      await setup({ onMove: move => {
        moves.push(move)
        move.waitUntil(new Promise<void>((resolve, reject) => { answers.push({ resolve, reject }) }))
      } })
      await focus(control('write'))
      await press('Enter', 'ArrowRight')
      announced()
      await press('Enter')
      expect(cards()).toMatchObject({ todo: 'draw,fixed', done: 'write,plan' })
      expect(node('[data-kanban-card="write"]').dataset.pending).toBe('true')
      expect(document.activeElement).toBe(control('write'))
      expect(announced()).toBe('Moving Write to Done…')
      await press('Enter')
      expect(node('[data-lifted]')).toBeNull()
      expect(announced()).toBe('Moving Write to Done…')
      await view.act(() => { answers[0]!.reject(new Error('Offline')) })
      expect(cards()).toMatchObject({ todo: 'write,draw,fixed', done: 'plan' })
      expect(announced()).toBe('Write was not moved. It is back in To do.')
      expect(document.activeElement).toBe(control('write'))
      await press('Enter', 'ArrowRight', 'Enter')
      announced()
      await view.act(() => { accept(moves[1]!); answers[1]!.resolve() })
      expect(cards()).toMatchObject({ todo: 'draw,fixed', done: 'write,plan' })
      expect(node('[data-pending]')).toBeNull()
      expect(announced()).toBe('Write moved to Done, position 1 of 2.')
    })

    it('drags with a mouse from anywhere on the card', async () => {
      mockLayout()
      const onMove = await setup()
      const content = node('[data-kanban-card="write"] .kanban-content')
      await pointer('pointerdown', content, 10, 50)
      await pointer('pointermove', document, 12, 51)
      expect(node('.kanban-ghost')).toBeNull()
      await pointer('pointermove', document, 450, 70)
      expect(node('.kanban-ghost').getAttribute('aria-hidden')).toBe('true')
      expect(node('[data-kanban-column="done"]').dataset.over).toBe('true')
      expect(node('[data-kanban-column="review"]').dataset.blocked).toBe('true')
      expect(node('[data-kanban-card="plan"]').dataset.drop).toBe('after')
      expect(cards().todo).toBe('write,draw,fixed')
      await pointer('pointerup', document, 450, 70)
      expect(onMove.mock.calls[0]![0]).toMatchObject({ card: 'write', from: 'todo', to: 'done', index: 1 })
      expect(cards().done).toBe('plan,write')
      expect(node('.kanban-ghost')).toBeNull()
      // The browser sends a click after the drag. It must not open the menu.
      await click(control('write'))
      expect(items()).toHaveLength(0)
    })

    it('drags by touch only from the handle, and cancels outside the board, over a full column, and on Escape', async () => {
      mockLayout()
      const onMove = await setup()
      await pointer('pointerdown', node('[data-kanban-card="draw"] .kanban-content'), 10, 90, 'touch')
      await pointer('pointermove', document, 700, 60, 'touch')
      expect(node('.kanban-ghost')).toBeNull()
      const drag = async (x: number, y: number) => {
        await pointer('pointerdown', control('draw'), 10, 90, 'touch')
        await pointer('pointermove', document, x, y, 'touch')
      }
      await drag(300, 60)
      await pointer('pointerup', document, 300, 60, 'touch')
      expect(announced()).toBe('Review is full. Move cancelled. Draw stays in To do.')
      await drag(700, 900)
      await pointer('pointerup', document, 700, 900, 'touch')
      expect(announced()).toBe('Move cancelled. Draw stays in To do.')
      await drag(700, 60)
      await press('Escape')
      expect(node('.kanban-ghost')).toBeNull()
      await pointer('pointerup', document, 700, 60, 'touch')
      expect(onMove).not.toHaveBeenCalled()
      await drag(700, 60)
      await pointer('pointerup', document, 700, 60, 'touch')
      expect(cards()).toMatchObject({ todo: 'write,fixed', later: 'draw' })
    })

    it('keeps disabled cards in place, and hides the controls of a read-only board', async () => {
      const onMove = await setup()
      await focus(control('fixed'))
      expect(control('fixed').getAttribute('aria-disabled')).toBe('true')
      await press('Enter')
      expect(announced()).toBe('Fixed cannot be moved.')
      await click(control('fixed', 'menu'))
      expect(items()).toHaveLength(0)
      expect(onMove).not.toHaveBeenCalled()
      await view.act(() => { view.set({ readOnly: true }) })
      expect(view.container.querySelector('button, [role="menu"]')).toBeNull()
      expect(cards().todo).toBe('write,draw,fixed')
    })

    it('uses the owner\'s labels, and follows data that changes during a move', async () => {
      await setup({ labels: { empty: 'Немає карток', moveUp: 'Вище', lifted: card => `Взято: ${card}` } })
      expect(node('[data-kanban-column="later"] .kanban-empty').textContent).toBe('Немає карток')
      await focus(control('draw'))
      await press('Enter')
      expect(announced()).toBe('Взято: Draw')
      columns = columns.map(column => ({ ...column, cards: column.cards.filter(({ value }) => value !== 'draw') }))
      await view.act(() => { view.set({ columns }) })
      expect(node('[data-lifted]')).toBeNull()
      expect(document.activeElement).toBe(control('fixed'))
    })
  })
}
