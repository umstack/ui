import { afterEach, describe, expect, it, vi } from 'vitest'
import { KanbanController, KanbanState, moveKanbanCard } from '../kanban.js'
import type { KanbanColumn, KanbanMoveEvent } from '../kanban.js'

const columns: KanbanColumn[] = [
  { value: 'a', label: 'A', cards: [{ value: '1', label: 'One' }, { value: '2', label: 'Two' }] },
  { value: 'b', label: 'B', limit: 1, cards: [{ value: '3', label: 'Three' }, { value: '4', label: 'Four' }] },
  { value: 'c', label: 'C', limit: 2, cards: [{ value: '5', label: 'Five' }] },
]
const shown = (state: KanbanState) => state.columns.map(({ cards }) => cards.map(({ key }) => key).join())

it('applies a move without changing the given columns, and ignores a card or column that is gone', () => {
  const move = { card: '1', from: 'a', to: 'c', fromIndex: 0, index: 1 }
  const next = moveKanbanCard(columns, move)
  expect(next.map(({ cards }) => cards.map(({ value }) => value).join())).toEqual(['2', '3,4', '5,1'])
  expect(next[1]).toBe(columns[1])
  expect(columns[0]!.cards).toHaveLength(2)
  expect(moveKanbanCard(columns, { ...move, from: 'a', to: 'a' })[0]!.cards.map(({ value }) => value)).toEqual(['2', '1'])
  expect(moveKanbanCard(columns, { ...move, card: 'gone' })).toEqual(columns)
  expect(moveKanbanCard(columns, { ...move, to: 'gone' })).toEqual(columns)
})

describe('KanbanState', () => {
  it('makes fresh cards for each step, reads only the fields a card shows, and asks the labels again', () => {
    let language = 'en'
    const labels = { move: (label: string) => label === 'Two' ? `${language} ${label}` : label, instructions: 'Old' }
    const guarded = { value: '1', label: 'One', get owner(): string { throw new Error('not shown') } }
    const state = new KanbanState({ columns: [{ value: 'a', label: 'A', cards: [guarded, { value: '2', label: 'Two' }, { value: '3', label: 'Three' }] }], labels })
    const before = state.columns[0]!.cards
    language = 'uk'
    state.setActive('3')
    const { cards } = state.columns[0]!
    expect(cards.map(({ handleAttributes }) => handleAttributes['aria-label'])).toEqual(['One', 'uk Two', 'Three'])
    expect(cards.some(card => before.includes(card))).toBe(false)
  })

  it('ignores repeated columns and cards', () => {
    const state = new KanbanState({ columns: [columns[0]!, { value: 'a', label: 'Again', cards: [] }, { value: 'x', label: 'X', cards: [{ value: '1', label: 'Copy' }] }] })
    expect(shown(state)).toEqual(['1,2', ''])
  })

  it('lets a column above its limit give cards away and reorder, but not take any', () => {
    const state = new KanbanState({ columns })
    expect(state.columns[1]!.attributes['data-over-limit']).toBe('true')
    expect(state.accepts('b', '1')).toBe(false)
    state.lift('3', 'pointer')
    expect(state.aim({ column: 'b', index: 9 })).toBe(true)
    expect(state.drop()).toEqual({ card: '3', from: 'b', to: 'b', fromIndex: 0, index: 1 })
    expect(state.lift('4', 'keyboard') && state.aimSideways(1).moved).toBe(true)
    expect(state.drop()).toEqual({ card: '4', from: 'b', to: 'c', fromIndex: 1, index: 1 })
  })

  it('counts unanswered moves against the limit and keeps them on top of new data', () => {
    const state = new KanbanState({ columns })
    const move = { card: '1', from: 'a', to: 'c', fromIndex: 0, index: 0 }
    state.begin(move)
    expect(shown(state)).toEqual(['2', '3,4', '1,5'])
    expect(state.accepts('c', '2')).toBe(false)
    state.sync({ columns: columns.slice(0, 2).concat({ ...columns[2]!, limit: undefined, cards: [{ value: '6', label: 'Six' }, { value: '5', label: 'Five' }] }) })
    expect(shown(state)).toEqual(['2', '3,4', '1,6,5'])
    state.answer(move)
    expect(shown(state)).toEqual(['1,2', '3,4', '6,5'])
    expect(state.takeResults()).toEqual(['One was not moved. It is back in A.'])
    expect(state.takeResults()).toEqual([])
  })

  it('takes a target away when its column fills up during a drag', () => {
    const state = new KanbanState({ columns })
    const full = [columns[0]!, columns[1]!, { ...columns[2]!, limit: 1 }]
    state.lift('1', 'pointer')
    state.aim({ column: 'c', index: 0 })
    state.sync({ columns: full })
    expect(state.drop()).toBeUndefined()
    state.sync({ columns })
    state.lift('1', 'keyboard')
    state.aim({ column: 'c', index: 0 })
    state.sync({ columns: full })
    expect(state.drag?.target).toMatchObject({ column: 'a', index: 0 })
  })
})

describe('KanbanController', () => {
  let abort = new AbortController()
  afterEach(() => { abort.abort(); vi.restoreAllMocks(); vi.unstubAllGlobals(); document.body.replaceChildren() })

  /** The smallest renderer that satisfies the controller. */
  function mount(onMove: (move: KanbanMoveEvent) => unknown) {
    abort = new AbortController()
    const state = new KanbanState({ columns, onMove })
    document.body.innerHTML = '<div class="kanban"><div class="kanban-columns"></div><div class="kanban-menu"></div></div>'
    const root = document.querySelector<HTMLElement>('.kanban')!
    const set = (node: Element, attributes: Record<string, string | undefined>) => {
      for (const [name, value] of Object.entries(attributes)) if (value !== undefined) node.setAttribute(name, value)
      return node
    }
    const add = (parent: Element, tag: string, attributes: Record<string, string | undefined>) => set(parent.appendChild(document.createElement(tag)), attributes)
    const render = () => {
      const board = root.querySelector('.kanban-columns')!
      board.replaceChildren()
      for (const column of state.columns) {
        const list = add(add(board, 'div', column.attributes), 'ul', { class: 'kanban-list' })
        for (const card of column.cards) add(add(list, 'li', card.attributes), 'button', card.handleAttributes)
      }
      controller.paint()
    }
    const controller = new KanbanController(state, root, render)
    controller.connect(abort.signal)
    render()
    const press = (key: string) => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    return { state, root, controller, press }
  }

  it('reports a throwing owner, puts the card back, and rejects a late waitUntil', () => {
    const report = vi.fn()
    vi.stubGlobal('reportError', report)
    let event: KanbanMoveEvent | undefined
    const error = new Error('Broken')
    const { state, controller, press } = mount(move => { event = move; throw error })
    controller.focus()
    press('Enter'); press('ArrowDown'); press('Enter')
    expect(report).toHaveBeenCalledExactlyOnceWith(error)
    expect(shown(state)[0]).toBe('1,2')
    expect(state.canMove('1')).toBe(true)
    expect(() => event!.waitUntil(Promise.resolve())).toThrow('while the move event is being handled')
  })

  it('waits for a returned promise and does not render after it is disconnected', async () => {
    let resolve!: () => void
    const { state, controller, press, root } = mount(() => new Promise<void>(done => { resolve = done }))
    controller.focus()
    press('Enter'); press('ArrowDown'); press('Enter')
    expect(shown(state)[0]).toBe('2,1')
    abort.abort()
    const before = root.innerHTML
    resolve()
    for (let i = 0; i < 6; i++) await Promise.resolve()
    expect(shown(state)[0]).toBe('1,2')
    expect(root.innerHTML).toBe(before)
    expect(document.querySelector('[data-um-announcer]')).toBeNull()
  })

  it('scrolls the board while the pointer rests at its edge, and stops with the drag', () => {
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback))
    const cancelFrame = vi.fn()
    vi.stubGlobal('cancelAnimationFrame', cancelFrame)
    const { root } = mount(() => {})
    const board = root.querySelector('.kanban-columns')!
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 400, 300))
    const fire = (type: string, target: EventTarget, clientX: number) =>
      target.dispatchEvent(new PointerEvent(type, { bubbles: true, isPrimary: true, pointerId: 1, pointerType: 'mouse', clientX, clientY: 150 }))
    fire('pointerdown', root.querySelector('[data-kanban-card="1"]')!, 200)
    fire('pointermove', document, 390)
    frames.shift()!(0)
    expect(board.scrollLeft).toBe(12)
    fire('pointermove', document, 10)
    frames.shift()!(0)
    expect(board.scrollLeft).toBe(0)
    fire('pointercancel', document, 10)
    expect(cancelFrame).toHaveBeenCalledOnce()
    expect(root.querySelector('.kanban-ghost')).toBeNull()
  })
})
