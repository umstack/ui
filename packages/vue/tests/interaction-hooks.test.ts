import { createApp, createSSRApp, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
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

const DemoComponent = {
  setup() {
    const rovingRef = ref<HTMLDivElement | null>(null)
    const trapRef = ref<HTMLDivElement | null>(null)
    const dragRef = ref<HTMLButtonElement | null>(null)
    const longPressRef = ref<HTMLButtonElement | null>(null)
    const swipeRef = ref<HTMLDivElement | null>(null)
    const presenceRef = ref<HTMLDivElement | null>(null)

    const rows = ref(['a', 'b', 'c', 'd'])
    const locks = ref(['c'])
    const trapActive = ref(false)
    const trapLoose = ref(false)
    const holdMounted = ref(true)
    const locked = ref(false)
    const longPressCount = ref(0)
    const dropped = ref<string[]>([])
    const pasted = ref<string[]>([])
    const open = ref(false)

    const selection = useRowSelection(() => ({ keys: rows.value, disabledKeys: locks.value }))
    useRovingFocus(rovingRef)
    useFocusTrap(trapRef, () => ({
      active: trapActive.value,
      allowOutsideFocus: trapLoose.value,
      onEscape: () => { trapActive.value = false },
    }))
    useScrollLock(locked)
    const viewport = useVisualViewport()
    useLongPress(longPressRef, { delay: 300, onLongPress: () => { longPressCount.value++ } })
    const swipe = useSwipe(swipeRef, { axis: 'horizontal', threshold: 40 })
    const drag = useDrag(dragRef, { keyboardStep: 10, label: 'Task card' })
    const pageDrop = usePageDrop({ accept: 'image/*', onDrop: files => { dropped.value = files.map(f => f.name) } })
    usePasteImage({ onPaste: files => { pasted.value = files.map(f => f.name) } })
    const presence = usePresence(open, presenceRef)

    return () => h('div', [
      h('button', { type: 'button', 'data-ihook': 'row-all', onClick: selection.toggleAll }, 'All'),
      h('button', { type: 'button', 'data-ihook': 'row-shrink', onClick: () => { rows.value = ['a', 'd'] } }, 'Shrink'),
      // Changed in place, as Vue owners often do.
      h('button', { type: 'button', 'data-ihook': 'row-lock', onClick: () => { locks.value.push('b') } }, 'Lock b'),
      ...rows.value.map(key =>
        h('button', {
          key,
          type: 'button',
          'data-ihook': `row-${key}`,
          'data-flags': `${selection.isSelected(key) ? 'selected' : ''}${selection.isDisabled(key) ? 'disabled' : ''}`,
          onClick: (event: MouseEvent) => selection.toggle(key, { shiftKey: event.shiftKey }),
        }, key),
      ),
      h('output', { 'data-ihook': 'row-state' }, `${selection.selectAllState.value}:${selection.selectedCount.value}:${selection.selectedKeys.value.join(',')}`),

      h('div', { ref: rovingRef, 'data-ihook': 'roving' }, [
        h('button', { type: 'button', 'data-ihook': 'roving-item' }, 'One'),
        h('button', { type: 'button', 'data-ihook': 'roving-item', disabled: true }, 'Two'),
        h('button', { type: 'button', 'data-ihook': 'roving-item' }, 'Three'),
      ]),
      h('button', { type: 'button', 'data-ihook': 'trap-toggle', onClick: () => { trapActive.value = !trapActive.value } }, 'Trap'),
      h('button', { type: 'button', 'data-ihook': 'trap-option', onClick: () => { trapLoose.value = !trapLoose.value } }, 'Loose'),
      h('div', { ref: trapRef, 'data-ihook': 'trap-box' }, [
        h('button', { type: 'button', 'data-ihook': 'trap-first' }, 'First'),
        h('button', { type: 'button', 'data-ihook': 'trap-last' }, 'Last'),
      ]),

      h('button', { type: 'button', 'data-ihook': 'lock-toggle', onClick: () => { locked.value = !locked.value } }, 'Lock'),
      h('output', { 'data-ihook': 'viewport-state' }, `${viewport.value.keyboardOpen}:${viewport.value.keyboardInset}`),

      h('button', { type: 'button', 'data-ihook': 'longpress-mount', onClick: () => { holdMounted.value = !holdMounted.value } }, 'Mount'),
      holdMounted.value ? h('button', { ref: longPressRef, type: 'button', 'data-ihook': 'longpress-btn' }, 'Hold') : null,
      h('output', { 'data-ihook': 'longpress-count' }, String(longPressCount.value)),

      h('div', { ref: swipeRef, 'data-ihook': 'swipe-area' }, 'Swipe'),
      h('output', { 'data-ihook': 'swipe-dir' }, swipe.direction.value ?? 'none'),

      h('button', { ref: dragRef, type: 'button', 'data-ihook': 'drag-item' }, 'Task card'),
      h('output', { 'data-ihook': 'drag-status' }, `${drag.value.dragging}:${drag.value.mode ?? 'none'}:${drag.value.delta.x},${drag.value.delta.y}`),

      h('output', { 'data-ihook': 'drop-state' }, `${pageDrop.dragging.value}:${dropped.value.join(',')}`),
      h('output', { 'data-ihook': 'paste-state' }, pasted.value.join(',')),

      h('button', { type: 'button', 'data-ihook': 'presence-toggle', onClick: () => { open.value = !open.value } }, 'Toggle panel'),
      h('output', { 'data-ihook': 'presence-state' }, `${presence.present.value}:${presence.state.value}`),
      presence.present.value
        ? h('div', {
            ref: presenceRef,
            'data-ihook': 'presence-box',
            'data-state': presence.state.value,
          }, 'Panel')
        : null,
    ])
  },
}

interactionHooksContract('Vue', host => {
  const app = createApp(DemoComponent)
  app.mount(host)
  return {
    flush: async () => {
      await nextTick()
      await Promise.resolve()
      await nextTick()
    },
    destroy: () => app.unmount(),
  }
})

it('renders all 11 interaction hooks cleanly during SSR', async () => {
  const html = await renderToString(createSSRApp(DemoComponent))
  expect(html).toContain('data-ihook="viewport-state">false:0</output>')
  expect(html).toContain('data-ihook="presence-state">false:closed</output>')
})
