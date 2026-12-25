import { createRoot, on, ref, type Handle } from '@remix-run/component'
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
} from '@umstack/remix/hooks'
import { interactionHooksCopy } from './interaction-hooks-copy'

const frameStyle = { border: '1px dashed var(--um-default-300,#d4d4d8)', borderRadius: 'var(--um-radius-medium,8px)', padding: '0.75rem' }
const tileStyle = { border: '1px solid var(--um-default-200,#e4e4e7)', borderRadius: 'var(--um-radius-medium,8px)', padding: '0.5rem 0.75rem' }

function InteractionHooksDemo(handle: Handle) {
  const t = interactionHooksCopy()
  let status = t.ready
  let trapActive = false
  let scrollLocked = false
  let noticeOpen = false
  let place = { x: 0, y: 0 }
  let root: HTMLElement | undefined

  const change = (update: () => void) => () => {
    update()
    void handle.update()
  }
  const report = (message: string) => {
    status = message
    void handle.update()
  }

  const selection = useRowSelection(handle, { keys: t.subjects, disabledKeys: [t.closedSubject] })
  const roving = useRovingFocus(handle)
  const trap = useFocusTrap(handle, undefined, { active: () => trapActive, onEscape: change(() => { trapActive = false }) })
  const scrollLock = useScrollLock(handle, () => scrollLocked)
  const viewport = useVisualViewport(handle)
  const longPress = useLongPress(handle, undefined, { onLongPress: () => report(t.archived) })
  const swipe = useSwipe(handle, undefined, {
    axis: 'horizontal',
    onSwipe: ({ direction }) => report(t.swiped(t.directions[direction])),
  })
  const drag = useDrag(handle, undefined, {
    label: t.dragName,
    labels: t.dragLabels,
    onEnd: ({ delta }) => {
      place = { x: place.x + delta.x, y: place.y + delta.y }
      report(t.dropped(delta))
    },
  })
  // The page around this demo takes files too, so this one listens on its own element.
  const pageDrop = usePageDrop(handle, () => ({ target: root, accept: 'image/*,.pdf', onDrop: files => report(t.filesDropped(files)) }))
  usePasteImage(handle, () => ({ target: root, onPaste: files => report(t.filesPasted(files)) }))
  const presence = usePresence(handle, () => noticeOpen)

  return () => {
    scrollLock.sync()
    const { dragging, delta } = drag.state()
    const offset = dragging ? { x: place.x + delta.x, y: place.y + delta.y } : place
    return (
      <div mix={ref((node: HTMLElement) => { root = node })} style={{ display: 'grid', gap: '0.75rem' }}>
        <div role="group" aria-label={t.subjectsLabel} style={{ display: 'flex', gap: '0.375rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" mix={on('click', () => { selection.toggleAll() })}>{t.selectAll}</button>
          {t.subjects.map(key => (
            <button
              key={key}
              type="button"
              disabled={selection.isDisabled(key)}
              aria-pressed={selection.isSelected(key)}
              mix={on('click', event => { selection.toggle(key, { shiftKey: event.shiftKey }) })}
            >
              {selection.isSelected(key) ? '✓ ' : ''}{key}
            </button>
          ))}
          <span>{t.selected(selection.selectedCount())}</span>
        </div>
        <div role="toolbar" aria-label={t.toolbar} style={{ display: 'flex', gap: '0.375rem' }} mix={roving.mix}>
          <button type="button">{t.bold}</button>
          <button type="button" disabled>{t.italic}</button>
          <button type="button">{t.code}</button>
        </div>
        <div style={{ ...frameStyle, display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }} mix={trap.mix}>
          <button type="button" mix={on('click', change(() => { trapActive = !trapActive }))}>{trapActive ? t.trapOff : t.trapOn}</button>
          <button type="button" mix={on('click', change(() => { scrollLocked = !scrollLocked }))}>{scrollLocked ? t.lockOff : t.lockOn}</button>
          <button type="button" mix={longPress.mix}>{longPress.pressing() ? t.holding : t.hold}</button>
          <button type="button" style={{ translate: `${offset.x}px ${offset.y}px` }} mix={drag.mix}>{t.dragCard}</button>
        </div>
        <div style={frameStyle} mix={swipe.mix}>{t.swipe}</div>
        <div style={frameStyle}>{pageDrop.dragging() ? t.filesOver : t.filesHint}</div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <button type="button" mix={on('click', change(() => { noticeOpen = !noticeOpen }))}>{noticeOpen ? t.noticeHide : t.noticeShow}</button>
          {presence.present() && (
            <div
              data-state={presence.state()}
              style={{ ...tileStyle, animation: `var(--um-animation-appearance-${presence.state() === 'closing' ? 'out' : 'in'})` }}
              mix={presence.mix}
            >
              {t.notice}
            </div>
          )}
        </div>
        <span>{t.viewport(viewport().width, viewport().height)}</span>
        <output aria-live="polite">{status}</output>
      </div>
    )
  }
}

export function mountRemixInteractionHooks(container: HTMLElement) {
  const root = createRoot(container)
  root.render(<InteractionHooksDemo />)
  return () => root.dispose()
}
