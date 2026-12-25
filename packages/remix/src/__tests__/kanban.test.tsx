import { createRoot } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { expect, it } from 'vitest'
import { kanbanColumns, kanbanContract } from '../../../core/test-support/kanban-contract.js'
import type { KanbanTestProps } from '../../../core/test-support/kanban-contract.js'
import { Kanban } from '../kanban.js'

kanbanContract('Remix', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let set!: (props: Partial<KanbanTestProps>) => void
  function Owner(handle: Handle) {
    let props = initial
    set = next => { props = { ...props, ...next }; void handle.update() }
    return () => <Kanban {...props} />
  }
  const flush = async () => { for (let i = 0; i < 6; i++) { await Promise.resolve(); root.flush() } }
  root.render(<Owner />)
  await flush()
  return { container, set: next => set(next), act: async interaction => { interaction(); await flush() }, destroy: () => root.dispose() }
})

it('renders custom card content', () => {
  const container = document.createElement('div')
  const root = createRoot(container)
  root.render(<Kanban columns={kanbanColumns} class="wide" renderCard={card => <strong>{card.label}</strong>} />)
  root.flush()
  expect(container.querySelector('.kanban.wide [data-kanban-card="write"] strong')!.textContent).toBe('Write')
  expect(container.querySelector('.kanban-description')).toBeNull()
  root.dispose()
})
