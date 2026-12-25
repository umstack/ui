import { act, StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import { kanbanColumns, kanbanContract } from '../../core/test-support/kanban-contract.js'
import type { KanbanTestProps } from '../../core/test-support/kanban-contract.js'
import { Kanban } from '../src/kanban.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try { await act(async () => { await fn() }) } finally { delete testGlobal.IS_REACT_ACT_ENVIRONMENT }
}

kanbanContract('React', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let set!: (props: Partial<KanbanTestProps>) => void
  function Owner() {
    const [props, setProps] = useState(initial)
    set = next => setProps(previous => ({ ...previous, ...next }))
    return <Kanban {...props} />
  }
  await runAct(() => { root.render(<StrictMode><Owner /></StrictMode>) })
  return { container, set: next => set(next), act: runAct, destroy: () => runAct(() => { root.unmount() }) }
})

it('renders the complete board on the server, with root props and custom cards', () => {
  const host = document.createElement('div')
  host.innerHTML = renderToString(
    <Kanban id="work" className="wide" aria-labelledby="heading" headingLevel={2} columns={kanbanColumns} renderCard={card => <a href={`#${card.value}`}>{card.label}</a>} />,
  )
  expect(host.firstElementChild!.id).toBe('work')
  expect(host.firstElementChild!.className).toBe('kanban wide')
  expect(host.firstElementChild!.getAttribute('aria-labelledby')).toBe('heading')
  expect(host.querySelectorAll('[role="heading"][aria-level="2"]')).toHaveLength(4)
  expect(host.querySelector('[data-kanban-card="draw"] a')!.textContent).toBe('Draw')
  expect(host.querySelectorAll('[tabindex="0"]')).toHaveLength(2)
})
