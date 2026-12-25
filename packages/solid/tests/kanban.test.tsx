import { createSignal, flush as flushSolid } from 'solid-js'
import { render } from '@solidjs/web'
import { afterEach, expect, it } from 'vitest'
import { kanbanColumns, kanbanContract } from '../../core/test-support/kanban-contract.js'
import type { KanbanTestProps } from '../../core/test-support/kanban-contract.js'
import { Kanban, moveKanbanCard } from '../src/kanban.js'

const flush = async () => { for (let i = 0; i < 6; i++) { flushSolid(); await Promise.resolve() } }

kanbanContract('Solid', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const [props, setProps] = createSignal<KanbanTestProps>({ ...initial })
  const destroy = render(() => <Kanban {...props()} />, container)
  await flush()
  return {
    container, destroy,
    set: next => { setProps(previous => ({ ...previous, ...next })) },
    act: async interaction => { interaction(); await flush() },
  }
})

let cleanup = () => {}
afterEach(() => { cleanup(); document.body.replaceChildren() })
it('keeps card elements and custom content while other cards move', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const [columns, setColumns] = createSignal(kanbanColumns)
  cleanup = render(() => <Kanban class="wide" columns={columns()} renderCard={card => <strong>{card.label}</strong>} />, container)
  await flush()
  const content = container.querySelector('.kanban.wide [data-kanban-card="draw"] strong')
  expect(content!.textContent).toBe('Draw')
  // A press focuses the card before the click, so its content must stay in place.
  container.querySelector<HTMLElement>('[data-kanban-card="draw"] button')!.focus()
  setColumns(moveKanbanCard(kanbanColumns, { card: 'write', from: 'todo', to: 'later', fromIndex: 0, index: 0 }))
  await flush()
  expect(container.querySelector('[data-kanban-card="draw"] strong')).toBe(content)
  expect(container.querySelector('[data-kanban-column="later"] strong')!.textContent).toBe('Write')
})
