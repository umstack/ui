import { createRoot, on } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { renderToString } from '@remix-run/component/server'
import { expect, it } from 'vitest'
import { interactionHooksContract } from '../../../core/test-support/interaction-hooks-contract.js'
import {
  useDrag,
  useFocusTrap,
  useLongPress,
  usePageDrop,
  usePasteImage,
  usePresence,
  useRovingFocus,
  useRowSelection,
  useScrollLock,
  useSwipe,
  useVisualViewport,
} from '../hooks.js'

function InteractionDemo(handle: Handle) {
  let rows = ['a', 'b', 'c', 'd']
  let locks = ['c']
  let trapActive = false
  let trapLoose = false
  let holdMounted = true
  let locked = false
  let longPressCount = 0
  let dropped: string[] = []
  let pasted: string[] = []
  let open = false

  const selection = useRowSelection(handle, () => ({ keys: rows, disabledKeys: locks }))
  const roving = useRovingFocus(handle)
  const trap = useFocusTrap(handle, undefined, () => ({
    active: trapActive,
    allowOutsideFocus: trapLoose,
    onEscape: () => {
      trapActive = false
      void handle.update()
    },
  }))
  const scrollLock = useScrollLock(handle, () => locked)
  const viewport = useVisualViewport(handle)
  const longPress = useLongPress(handle, undefined, {
    delay: 300,
    onLongPress: () => {
      longPressCount++
      void handle.update()
    },
  })
  const swipe = useSwipe(handle, undefined, { axis: 'horizontal', threshold: 40 })
  const drag = useDrag(handle, undefined, { keyboardStep: 10, label: 'Task card' })
  const pageDrop = usePageDrop(handle, {
    accept: 'image/*',
    onDrop: files => {
      dropped = files.map(f => f.name)
      void handle.update()
    },
  })
  usePasteImage(handle, {
    onPaste: files => {
      pasted = files.map(f => f.name)
      void handle.update()
    },
  })
  const presence = usePresence(handle, () => open)

  return () => {
    scrollLock.sync()
    const dragState = drag.state()
    const vp = viewport()
    const isPresent = presence.present()
    const presenceState = presence.state()
    return (
      <div>
        <button type="button" data-ihook="row-all" mix={on('click', () => { selection.toggleAll() })}>All</button>
        <button
          type="button"
          data-ihook="row-shrink"
          mix={on('click', () => {
            rows = ['a', 'd']
            void handle.update()
          })}
        >
          Shrink
        </button>
        <button
          type="button"
          data-ihook="row-lock"
          mix={on('click', () => {
            locks = ['b', 'c']
            void handle.update()
          })}
        >
          Lock b
        </button>
        {rows.map(key => (
          <button
            key={key}
            type="button"
            data-ihook={`row-${key}`}
            data-flags={`${selection.isSelected(key) ? 'selected' : ''}${selection.isDisabled(key) ? 'disabled' : ''}`}
            mix={on('click', event => { selection.toggle(key, { shiftKey: (event as MouseEvent).shiftKey }) })}
          >
            {key}
          </button>
        ))}
        <output data-ihook="row-state">{`${selection.selectAllState()}:${selection.selectedCount()}:${selection.selectedKeys().join(',')}`}</output>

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
        <button
          type="button"
          data-ihook="trap-option"
          mix={on('click', () => {
            trapLoose = !trapLoose
            void handle.update()
          })}
        >
          Loose
        </button>
        <div data-ihook="trap-box" mix={trap.mix}>
          <button type="button" data-ihook="trap-first">First</button>
          <button type="button" data-ihook="trap-last">Last</button>
        </div>

        <button
          type="button"
          data-ihook="lock-toggle"
          mix={on('click', () => {
            locked = !locked
            void handle.update()
          })}
        >
          Lock
        </button>
        <output data-ihook="viewport-state">{`${vp.keyboardOpen}:${vp.keyboardInset}`}</output>

        <button
          type="button"
          data-ihook="longpress-mount"
          mix={on('click', () => {
            holdMounted = !holdMounted
            void handle.update()
          })}
        >
          Mount
        </button>
        {holdMounted && <button key="hold" type="button" data-ihook="longpress-btn" mix={longPress.mix}>Hold</button>}
        <output data-ihook="longpress-count">{String(longPressCount)}</output>

        <div data-ihook="swipe-area" mix={swipe.mix}>Swipe</div>
        <output data-ihook="swipe-dir">{swipe.direction() ?? 'none'}</output>

        <button type="button" data-ihook="drag-item" mix={drag.mix}>Task card</button>
        <output data-ihook="drag-status">
          {`${dragState.dragging}:${dragState.mode ?? 'none'}:${dragState.delta.x},${dragState.delta.y}`}
        </output>

        <output data-ihook="drop-state">{`${pageDrop.dragging()}:${dropped.join(',')}`}</output>
        <output data-ihook="paste-state">{pasted.join(',')}</output>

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
          <div data-ihook="presence-box" data-state={presenceState} mix={presence.mix}>Panel</div>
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

it('renders all 11 interaction hooks cleanly on the server', async () => {
  const html = await renderToString(<InteractionDemo />)
  expect(html).toContain('data-ihook="viewport-state">false:0</output>')
  expect(html).toContain('data-ihook="presence-state">false:closed</output>')
})
