import { createRoot, on } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { interactionHooksContract } from '../../../core/test-support/interaction-hooks-contract.js'
import { useDrag, useFocusTrap, usePresence, useRovingFocus } from '../hooks.js'

function InteractionDemo(handle: Handle) {
  let trapActive = false
  let open = false

  const roving = useRovingFocus(handle)
  const trap = useFocusTrap(handle, undefined, {
    active: () => trapActive,
    onEscape: () => {
      trapActive = false
      void handle.update()
    },
  })
  const drag = useDrag(handle, undefined, { keyboardStep: 10, label: 'Task card' })
  const presence = usePresence(handle, () => open)

  return () => {
    const dragState = drag.state()
    const isPresent = presence.present()
    const presenceState = presence.state()
    return (
      <div>
        <div data-ihook="roving" mix={roving.mix}>
          <button type="button" data-ihook="roving-item">One</button>
          <button type="button" data-ihook="roving-item" disabled>Two</button>
          <button type="button" data-ihook="roving-item">Three</button>
        </div>
        <button
          type="button"
          data-ihook="trap-toggle"
          mix={on('click', () => {
            trapActive = !trapActive
            void handle.update()
          })}
        >
          Trap
        </button>
        <div data-ihook="trap-box" mix={trap.mix}>
          <button type="button" data-ihook="trap-first">First</button>
          <button type="button" data-ihook="trap-last">Last</button>
        </div>
        <button type="button" data-ihook="drag-item" mix={drag.mix}>Task card</button>
        <output data-ihook="drag-status">
          {`${dragState.dragging}:${dragState.mode ?? 'none'}:${dragState.delta.x},${dragState.delta.y}`}
        </output>
        <button
          type="button"
          data-ihook="presence-toggle"
          mix={on('click', () => {
            open = !open
            void handle.update()
          })}
        >
          Toggle panel
        </button>
        <output data-ihook="presence-state">{`${isPresent}:${presenceState}`}</output>
        {isPresent && (
          <div
            data-ihook="presence-box"
            data-state={presenceState}
            style={{ animationName: 'um-appearance-out', animationDuration: '150ms' }}
            mix={presence.mix}
          >
            Panel
          </div>
        )}
      </div>
    )
  }
}

interactionHooksContract('Remix', host => {
  const root = createRoot(host)
  root.render(<InteractionDemo />)
  root.flush()
  return {
    flush: async () => {
      await Promise.resolve()
      root.flush()
      await Promise.resolve()
      root.flush()
    },
    destroy: () => root.dispose(),
  }
})
