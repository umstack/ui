import { act, StrictMode, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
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
  const longPressRef = useRef<HTMLButtonElement>(null)
  const swipeRef = useRef<HTMLDivElement>(null)

  const [rows, setRows] = useState(['a', 'b', 'c', 'd'])
  const [locks, setLocks] = useState(['c'])
  const [trapActive, setTrapActive] = useState(false)
  const [trapLoose, setTrapLoose] = useState(false)
  const [holdMounted, setHoldMounted] = useState(true)
  const [locked, setLocked] = useState(false)
  const [longPressCount, setLongPressCount] = useState(0)
  const [dropped, setDropped] = useState<string[]>([])
  const [pasted, setPasted] = useState<string[]>([])
  const [open, setOpen] = useState(false)

  const selection = useRowSelection({ keys: rows, disabledKeys: locks })
  useRovingFocus(rovingRef)
  useFocusTrap(trapRef, { active: trapActive, allowOutsideFocus: trapLoose, onEscape: () => setTrapActive(false) })
  useScrollLock(locked)
  const viewport = useVisualViewport()
  useLongPress(longPressRef, { delay: 300, onLongPress: () => setLongPressCount(c => c + 1) })
  const swipe = useSwipe(swipeRef, { axis: 'horizontal', threshold: 40 })
  const drag = useDrag(dragRef, { keyboardStep: 10, label: 'Task card' })
  const pageDrop = usePageDrop({ accept: 'image/*', onDrop: files => setDropped(files.map(f => f.name)) })
  usePasteImage({ onPaste: files => setPasted(files.map(f => f.name)) })
  const presence = usePresence<HTMLDivElement>(open)

  return (
    <div>
      <button type="button" data-ihook="row-all" onClick={selection.toggleAll}>All</button>
      <button type="button" data-ihook="row-shrink" onClick={() => setRows(['a', 'd'])}>Shrink</button>
      <button type="button" data-ihook="row-lock" onClick={() => setLocks(['b', 'c'])}>Lock b</button>
      {rows.map(key => (
        <button
          key={key}
          type="button"
          data-ihook={`row-${key}`}
          data-flags={`${selection.isSelected(key) ? 'selected' : ''}${selection.isDisabled(key) ? 'disabled' : ''}`}
          onClick={event => selection.toggle(key, { shiftKey: event.shiftKey })}
        >
          {key}
        </button>
      ))}
      <output data-ihook="row-state">{`${selection.selectAllState}:${selection.selectedCount}:${selection.selectedKeys.join(',')}`}</output>

      <div ref={rovingRef} data-ihook="roving">
        <button type="button" data-ihook="roving-item">One</button>
        <button type="button" data-ihook="roving-item" disabled>Two</button>
        <button type="button" data-ihook="roving-item">Three</button>
      </div>

      <button type="button" data-ihook="trap-toggle" onClick={() => setTrapActive(prev => !prev)}>Trap</button>
      <button type="button" data-ihook="trap-option" onClick={() => setTrapLoose(prev => !prev)}>Loose</button>
      <div ref={trapRef} data-ihook="trap-box">
        <button type="button" data-ihook="trap-first">First</button>
        <button type="button" data-ihook="trap-last">Last</button>
      </div>

      <button type="button" data-ihook="lock-toggle" onClick={() => setLocked(prev => !prev)}>Lock</button>
      <output data-ihook="viewport-state">{`${viewport.keyboardOpen}:${viewport.keyboardInset}`}</output>

      <button type="button" data-ihook="longpress-mount" onClick={() => setHoldMounted(prev => !prev)}>Mount</button>
      {holdMounted && <button ref={longPressRef} type="button" data-ihook="longpress-btn">Hold</button>}
      <output data-ihook="longpress-count">{String(longPressCount)}</output>

      <div ref={swipeRef} data-ihook="swipe-area">Swipe</div>
      <output data-ihook="swipe-dir">{swipe.direction ?? 'none'}</output>

      <button ref={dragRef} type="button" data-ihook="drag-item">Task card</button>
      <output data-ihook="drag-status">
        {`${drag.dragging}:${drag.mode ?? 'none'}:${drag.delta.x},${drag.delta.y}`}
      </output>

      <output data-ihook="drop-state">{`${pageDrop.dragging}:${dropped.join(',')}`}</output>
      <output data-ihook="paste-state">{pasted.join(',')}</output>

      <button type="button" data-ihook="presence-toggle" onClick={() => setOpen(prev => !prev)}>
        Toggle panel
      </button>
      <output data-ihook="presence-state">{`${presence.present}:${presence.state}`}</output>
      {presence.present && (
        <div ref={presence.ref} data-ihook="presence-box" data-state={presence.state}>Panel</div>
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

it('renders all 11 interaction hooks cleanly on the server', () => {
  const html = renderToString(<InteractionDemo />)
  expect(html).toContain('data-ihook="viewport-state">false:0</output>')
  expect(html).toContain('data-ihook="presence-state">false:closed</output>')
})

it('625: a value memoized on isSelected follows the selection, as the React Compiler does it', async () => {
  function Row() {
    const { isSelected, toggle } = useRowSelection({ keys: ['a'] })
    const label = useMemo(() => (isSelected('a') ? 'selected' : 'free'), [isSelected])
    return <button type="button" onClick={() => toggle('a')}>{label}</button>
  }
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  await runAct(async () => { root.render(<Row />) })
  await runAct(async () => { host.querySelector('button')!.click() })
  expect(host.textContent).toBe('selected')
  await runAct(async () => { root.unmount() })
  host.remove()
})
