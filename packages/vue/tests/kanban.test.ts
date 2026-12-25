import { createApp, h, nextTick, reactive, shallowReactive } from 'vue'
import { afterEach, expect, it } from 'vitest'
import { kanbanContract } from '../../core/test-support/kanban-contract.js'
import type { KanbanTestProps } from '../../core/test-support/kanban-contract.js'
import { Kanban } from '../src/kanban.js'
import type { KanbanCard, KanbanColumn } from '../src/kanban.js'

const flush = async () => { for (let i = 0; i < 6; i++) await nextTick() }

kanbanContract('Vue', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const state = shallowReactive<KanbanTestProps>({ ...initial })
  const app = createApp({ render: () => h(Kanban, { ...state }) })
  app.mount(container)
  await flush()
  return {
    container,
    set: next => { Object.assign(state, next) },
    act: async interaction => { interaction(); await flush() },
    destroy: () => app.unmount(),
  }
})

const cleanup: (() => void)[] = []
afterEach(() => { cleanup.splice(0).forEach(fn => fn()); document.body.replaceChildren() })
it('forwards attributes, follows in-place edits, and renders the card slot', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const columns = reactive<{ value: string; label: string; cards: KanbanCard[] }[]>([
    { value: 'a', label: 'A', cards: [{ value: 'x', label: 'X' }] }, { value: 'b', label: 'B', cards: [] },
  ])
  const app = createApp({ render: () => h(Kanban, {
    columns: columns as KanbanColumn[], class: 'wide', 'aria-label': 'Work',
    onMove: ({ from, fromIndex, to, index }) => {
      const [card] = columns.find(({ value }) => value === from)!.cards.splice(fromIndex, 1)
      columns.find(({ value }) => value === to)!.cards.splice(index, 0, card!)
    },
  }, { card: ({ card }: { card: KanbanCard }) => h('strong', card.label) }) })
  cleanup.push(() => app.unmount())
  app.mount(container)
  expect(container.querySelector('.kanban.wide')!.getAttribute('aria-label')).toBe('Work')
  columns[0]!.cards[0]!.label = 'Renamed'
  container.querySelector<HTMLElement>('[data-kanban-control="menu"]')!.click()
  await flush()
  container.querySelector<HTMLElement>('[data-kanban-item="column:b"]')!.click()
  await flush()
  expect(container.querySelector('[data-kanban-column="b"] strong')!.textContent).toBe('Renamed')
  expect(container.querySelector('[data-kanban-column="a"] li')).toBeNull()
})
