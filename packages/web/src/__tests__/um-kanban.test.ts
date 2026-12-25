import '../register.js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { kanbanColumns, kanbanContract } from '../../../core/test-support/kanban-contract.js'
import type { KanbanTestProps } from '../../../core/test-support/kanban-contract.js'
import type { KanbanMoveEvent } from '@umstack/core'
import { moveKanbanCard } from '../elements/um-kanban.js'
import type { UmKanban } from '../elements/um-kanban.js'

function apply(element: UmKanban, props: Partial<KanbanTestProps>) {
  if (props.label) element.setAttribute('label', props.label)
  if (props.labels) element.labels = props.labels
  if (props.readOnly !== undefined) element.readOnly = props.readOnly
  if (props.columns) element.columns = props.columns
}

kanbanContract('Web', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const element = document.createElement('um-kanban') as UmKanban
  element.addEventListener('um-move', event => { initial.onMove?.((event as CustomEvent<KanbanMoveEvent>).detail) })
  apply(element, initial)
  container.append(element)
  return {
    container,
    set: next => apply(element, next),
    act: async interaction => { interaction(); for (let i = 0; i < 6; i++) await Promise.resolve() },
    destroy: () => container.remove(),
  }
})

describe('UmKanban', () => {
  afterEach(() => document.body.replaceChildren())
  const mount = (attributes = '') => {
    document.body.innerHTML = `<um-kanban label="Work" ${attributes}></um-kanban>`
    return document.querySelector<UmKanban>('um-kanban')!
  }

  it('reads columns from JSON and ignores malformed entries', () => {
    const element = mount(`columns='[{"value":"a","label":"A","limit":"2","cards":[{"value":"x","label":"X"},{"value":1},null]},{"value":"b","label":"B"},{"label":"C"}]'`)
    expect([...element.querySelectorAll('.kanban-title')].map(({ textContent }) => textContent)).toEqual(['A', 'B'])
    expect([...element.querySelectorAll('.kanban-content')].map(({ textContent }) => textContent)).toEqual(['X'])
    expect(element.querySelector('.kanban-count')!.textContent).toBe('1')
    element.setAttribute('columns', 'not json')
    expect(element.querySelectorAll('.kanban-column')).toHaveLength(0)
  })

  it('renders custom cards once per change, keeps their elements, and moves once after reconnecting', () => {
    const element = mount()
    element.renderCard = vi.fn(card => Object.assign(document.createElement('a'), { href: '#', textContent: card.label }))
    element.columns = kanbanColumns
    const link = element.querySelector('[data-kanban-card="draw"] a')
    expect(link!.textContent).toBe('Draw')
    element.columns = moveKanbanCard(kanbanColumns, { card: 'write', from: 'todo', to: 'later', fromIndex: 0, index: 0 })
    expect(element.querySelector('[data-kanban-card="draw"] a')).toBe(link)
    const moves = vi.fn()
    element.addEventListener('um-move', moves)
    element.remove()
    document.body.append(element)
    element.querySelector<HTMLElement>('[data-kanban-card="draw"] [data-kanban-control="menu"]')!.click()
    element.querySelector<HTMLElement>('[data-kanban-item="down"]')!.click()
    expect(moves).toHaveBeenCalledOnce()
  })
})
