import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { interactionHooksContract } from '../../core/test-support/interaction-hooks-contract.js'
import { useDrag, useFocusTrap, usePresence, useRovingFocus } from '../src/hooks.js'

function InteractionDemo() {
  const [rovingEl, setRovingEl] = createSignal<HTMLDivElement | undefined>(undefined)
  const [trapEl, setTrapEl] = createSignal<HTMLDivElement | undefined>(undefined)
  const [dragEl, setDragEl] = createSignal<HTMLButtonElement | undefined>(undefined)
  const [presenceEl, setPresenceEl] = createSignal<HTMLDivElement | undefined>(undefined)
  const [trapActive, setTrapActive] = createSignal(false)
  const [open, setOpen] = createSignal(false)

  useRovingFocus(rovingEl)
  useFocusTrap(trapEl, { active: trapActive, onEscape: () => setTrapActive(false) })
  const drag = useDrag(dragEl, { keyboardStep: 10, label: 'Task card' })
  const presence = usePresence(open, presenceEl)

  return (
    <div>
      <div ref={setRovingEl} data-ihook="roving">
        <button type="button" data-ihook="roving-item">One</button>
        <button type="button" data-ihook="roving-item" disabled>Two</button>
        <button type="button" data-ihook="roving-item">Three</button>
      </div>
      <button type="button" data-ihook="trap-toggle" onClick={() => setTrapActive(prev => !prev)}>
        Trap
      </button>
      <div ref={setTrapEl} data-ihook="trap-box">
        <button type="button" data-ihook="trap-first">First</button>
        <button type="button" data-ihook="trap-last">Last</button>
      </div>
      <button ref={setDragEl} type="button" data-ihook="drag-item">Task card</button>
      <output data-ihook="drag-status">
        {`${drag().dragging}:${drag().mode ?? 'none'}:${drag().delta.x},${drag().delta.y}`}
      </output>
      <button type="button" data-ihook="presence-toggle" onClick={() => setOpen(prev => !prev)}>
        Toggle panel
      </button>
      <output data-ihook="presence-state">{`${presence.present()}:${presence.state()}`}</output>
      {presence.present() && (
        <div
          ref={setPresenceEl}
          data-ihook="presence-box"
          data-state={presence.state()}
          style={{ 'animation-name': 'um-appearance-out', 'animation-duration': '150ms' }}
        >
          Panel
        </div>
      )}
    </div>
  )
}

interactionHooksContract('Solid', host => ({
  destroy: render(() => <InteractionDemo />, host),
  flush: async () => {
    flush()
    await Promise.resolve()
    flush()
  },
}))
