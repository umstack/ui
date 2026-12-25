import { act, StrictMode, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { interactionHooksContract } from '../../core/test-support/interaction-hooks-contract.js'
import { useDrag, useFocusTrap, usePresence, useRovingFocus } from '../src/hooks.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

function InteractionDemo() {
  const rovingRef = useRef<HTMLDivElement>(null)
  const trapRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<HTMLButtonElement>(null)
  const [trapActive, setTrapActive] = useState(false)
  const [open, setOpen] = useState(false)

  useRovingFocus(rovingRef)
  useFocusTrap(trapRef, { active: trapActive, onEscape: () => setTrapActive(false) })
  const drag = useDrag(dragRef, { keyboardStep: 10, label: 'Task card' })
  const presence = usePresence<HTMLDivElement>(open)

  return (
    <div>
      <div ref={rovingRef} data-ihook="roving">
        <button type="button" data-ihook="roving-item">One</button>
        <button type="button" data-ihook="roving-item" disabled>Two</button>
        <button type="button" data-ihook="roving-item">Three</button>
      </div>
      <button type="button" data-ihook="trap-toggle" onClick={() => setTrapActive(prev => !prev)}>
        Trap
      </button>
      <div ref={trapRef} data-ihook="trap-box">
        <button type="button" data-ihook="trap-first">First</button>
        <button type="button" data-ihook="trap-last">Last</button>
      </div>
      <button ref={dragRef} type="button" data-ihook="drag-item">Task card</button>
      <output data-ihook="drag-status">
        {`${drag.dragging}:${drag.mode ?? 'none'}:${drag.delta.x},${drag.delta.y}`}
      </output>
      <button type="button" data-ihook="presence-toggle" onClick={() => setOpen(prev => !prev)}>
        Toggle panel
      </button>
      <output data-ihook="presence-state">{`${presence.present}:${presence.state}`}</output>
      {presence.present && (
        <div
          ref={presence.ref}
          data-ihook="presence-box"
          data-state={presence.state}
          style={{ animationName: 'um-appearance-out', animationDuration: '150ms' }}
        >
          Panel
        </div>
      )}
    </div>
  )
}

interactionHooksContract('React', async host => {
  const root = createRoot(host)
  await runAct(async () => {
    root.render(
      <StrictMode>
        <InteractionDemo />
      </StrictMode>,
    )
  })
  return {
    flush: () => runAct(async () => {
      await Promise.resolve()
    }),
    destroy: () => runAct(async () => {
      root.unmount()
    }),
  }
})
