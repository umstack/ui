import { createApp, h, nextTick, ref } from 'vue'
import { interactionHooksContract } from '../../core/test-support/interaction-hooks-contract.js'
import { useDrag, useFocusTrap, usePresence, useRovingFocus } from '../src/hooks.js'

interactionHooksContract('Vue', host => {
  const app = createApp({
    setup() {
      const rovingRef = ref<HTMLDivElement | null>(null)
      const trapRef = ref<HTMLDivElement | null>(null)
      const dragRef = ref<HTMLButtonElement | null>(null)
      const presenceRef = ref<HTMLDivElement | null>(null)
      const trapActive = ref(false)
      const open = ref(false)

      useRovingFocus(rovingRef)
      useFocusTrap(trapRef, { active: trapActive, onEscape: () => { trapActive.value = false } })
      const drag = useDrag(dragRef, { keyboardStep: 10, label: 'Task card' })
      const presence = usePresence(open, presenceRef)

      return () => h('div', [
        h('div', { ref: rovingRef, 'data-ihook': 'roving' }, [
          h('button', { type: 'button', 'data-ihook': 'roving-item' }, 'One'),
          h('button', { type: 'button', 'data-ihook': 'roving-item', disabled: true }, 'Two'),
          h('button', { type: 'button', 'data-ihook': 'roving-item' }, 'Three'),
        ]),
        h('button', {
          type: 'button',
          'data-ihook': 'trap-toggle',
          onClick: () => { trapActive.value = !trapActive.value },
        }, 'Trap'),
        h('div', { ref: trapRef, 'data-ihook': 'trap-box' }, [
          h('button', { type: 'button', 'data-ihook': 'trap-first' }, 'First'),
          h('button', { type: 'button', 'data-ihook': 'trap-last' }, 'Last'),
        ]),
        h('button', { ref: dragRef, type: 'button', 'data-ihook': 'drag-item' }, 'Task card'),
        h('output', { 'data-ihook': 'drag-status' }, `${drag.value.dragging}:${drag.value.mode ?? 'none'}:${drag.value.delta.x},${drag.value.delta.y}`),
        h('button', {
          type: 'button',
          'data-ihook': 'presence-toggle',
          onClick: () => { open.value = !open.value },
        }, 'Toggle panel'),
        h('output', { 'data-ihook': 'presence-state' }, `${presence.present.value}:${presence.state.value}`),
        presence.present.value
          ? h('div', {
              ref: presenceRef,
              'data-ihook': 'presence-box',
              'data-state': presence.state.value,
              style: { animationName: 'um-appearance-out', animationDuration: '150ms' },
            }, 'Panel')
          : null,
      ])
    },
  })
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
