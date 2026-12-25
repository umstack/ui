import { createSignal, flush, For } from 'solid-js'
import { render } from '@solidjs/web'
import { interactionHooksContract } from '../../core/test-support/interaction-hooks-contract.js'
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
} from '../src/hooks.js'

function InteractionDemo() {
  const [rovingEl, setRovingEl] = createSignal<HTMLDivElement | undefined>(undefined)
  const [trapEl, setTrapEl] = createSignal<HTMLDivElement | undefined>(undefined)
  const [dragEl, setDragEl] = createSignal<HTMLButtonElement | undefined>(undefined)
  const [longPressEl, setLongPressEl] = createSignal<HTMLButtonElement | undefined>(undefined)
  const [swipeEl, setSwipeEl] = createSignal<HTMLDivElement | undefined>(undefined)
  const [presenceEl, setPresenceEl] = createSignal<HTMLDivElement | undefined>(undefined)

  const [rows, setRows] = createSignal(['a', 'b', 'c', 'd'])
  const [locks, setLocks] = createSignal(['c'])
  const [trapActive, setTrapActive] = createSignal(false)
  const [trapLoose, setTrapLoose] = createSignal(false)
  const [holdMounted, setHoldMounted] = createSignal(true)
  const [locked, setLocked] = createSignal(false)
  const [longPressCount, setLongPressCount] = createSignal(0)
  const [dropped, setDropped] = createSignal<string[]>([])
  const [pasted, setPasted] = createSignal<string[]>([])
  const [open, setOpen] = createSignal(false)

  const selection = useRowSelection(() => ({ keys: rows(), disabledKeys: locks() }))
  useRovingFocus(rovingEl)
  useFocusTrap(trapEl, () => ({
    active: trapActive(),
    allowOutsideFocus: trapLoose(),
    onEscape: () => setTrapActive(false),
  }))
  useScrollLock(locked)
  const viewport = useVisualViewport()
  useLongPress(longPressEl, { delay: 300, onLongPress: () => setLongPressCount(c => c + 1) })
  const swipe = useSwipe(swipeEl, { axis: 'horizontal', threshold: 40 })
  const drag = useDrag(dragEl, { keyboardStep: 10, label: 'Task card' })
  const pageDrop = usePageDrop({ accept: 'image/*', onDrop: files => setDropped(files.map(f => f.name)) })
  usePasteImage({ onPaste: files => setPasted(files.map(f => f.name)) })
  const presence = usePresence(open, presenceEl)

  return (
    <div>
      <button type="button" data-ihook="row-all" onClick={() => selection.toggleAll()}>All</button>
      <button type="button" data-ihook="row-shrink" onClick={() => setRows(['a', 'd'])}>Shrink</button>
      <button type="button" data-ihook="row-lock" onClick={() => setLocks(['b', 'c'])}>Lock b</button>
      <For each={rows()}>
        {key => (
          <button
            type="button"
            data-ihook={`row-${key}`}
            data-flags={`${selection.isSelected(key) ? 'selected' : ''}${selection.isDisabled(key) ? 'disabled' : ''}`}
            onClick={event => selection.toggle(key, { shiftKey: event.shiftKey })}
          >
            {key}
          </button>
        )}
      </For>
      <output data-ihook="row-state">{`${selection.selectAllState()}:${selection.selectedCount()}:${selection.selectedKeys().join(',')}`}</output>

      <div ref={setRovingEl} data-ihook="roving">
        <button type="button" data-ihook="roving-item">One</button>
        <button type="button" data-ihook="roving-item" disabled>Two</button>
        <button type="button" data-ihook="roving-item">Three</button>
      </div>
      <button type="button" data-ihook="trap-toggle" onClick={() => setTrapActive(prev => !prev)}>Trap</button>
      <button type="button" data-ihook="trap-option" onClick={() => setTrapLoose(prev => !prev)}>Loose</button>
      <div ref={setTrapEl} data-ihook="trap-box">
        <button type="button" data-ihook="trap-first">First</button>
        <button type="button" data-ihook="trap-last">Last</button>
      </div>

      <button type="button" data-ihook="lock-toggle" onClick={() => setLocked(prev => !prev)}>Lock</button>
      <output data-ihook="viewport-state">{`${viewport().keyboardOpen}:${viewport().keyboardInset}`}</output>

      <button type="button" data-ihook="longpress-mount" onClick={() => setHoldMounted(prev => !prev)}>Mount</button>
      {holdMounted() && <button ref={setLongPressEl} type="button" data-ihook="longpress-btn">Hold</button>}
      <output data-ihook="longpress-count">{String(longPressCount())}</output>

      <div ref={setSwipeEl} data-ihook="swipe-area">Swipe</div>
      <output data-ihook="swipe-dir">{swipe.direction() ?? 'none'}</output>

      <button ref={setDragEl} type="button" data-ihook="drag-item">Task card</button>
      <output data-ihook="drag-status">
        {`${drag().dragging}:${drag().mode ?? 'none'}:${drag().delta.x},${drag().delta.y}`}
      </output>

      <output data-ihook="drop-state">{`${pageDrop.dragging()}:${dropped().join(',')}`}</output>
      <output data-ihook="paste-state">{pasted().join(',')}</output>

      <button type="button" data-ihook="presence-toggle" onClick={() => setOpen(prev => !prev)}>
        Toggle panel
      </button>
      <output data-ihook="presence-state">{`${presence.present()}:${presence.state()}`}</output>
      {presence.present() && (
        <div ref={setPresenceEl} data-ihook="presence-box" data-state={presence.state()}>Panel</div>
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
