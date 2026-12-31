import { createApp, createSSRApp, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import { stateHooksContract, type StateHooksContractEnv } from '../../core/test-support/state-hooks-contract.js'
import {
  useAsyncAction,
  useCountdown,
  useCrossTabState,
  useDelayedLoading,
  useDictation,
  useFormDraft,
  useFullscreen,
  useIdle,
  useInViewport,
  useNetworkStatus,
  useObjectUrl,
  usePageVisibility,
  usePrintSection,
  useScrollPosition,
  useShare,
  useSpeechSynthesis,
  useTableUrlState,
  useThrottledCallback,
  useUndoRedo,
  useUnsavedChanges,
} from '../src/hooks.js'

function createDemoComponent(env: StateHooksContractEnv) {
  return {
    setup() {
      const unsaved = useUnsavedChanges()
      const draft = useFormDraft<{ title: string; password?: string }>({ key: 'sh-contract-draft', version: 1 })
      const restoredTitle = ref('')
      const action = useAsyncAction((): Promise<string> => env.runAsyncAction(action.signal()))
      const loading = ref(false)
      const spinnerVisible = useDelayedLoading(loading, { delayMs: 200, minDurationMs: 400 })
      const step = ref(0)
      const undo = useUndoRedo('v0', { groupWindowMs: 0 })
      const table = useTableUrlState({ sortableColumns: ['name', 'credits'], pageSizes: [10, 20] })
      const net = useNetworkStatus()
      const viewportEl = ref<HTMLDivElement | null>(null)
      const viewport = useInViewport(viewportEl)
      const scrollerEl = ref<HTMLDivElement | null>(null)
      const scroll = useScrollPosition(scrollerEl)
      const pageScroll = useScrollPosition()
      const missingScroll = useScrollPosition(() => undefined)
      const fsEl = ref<HTMLDivElement | null>(null)
      const fullscreen = useFullscreen(fsEl)
      const visibility = usePageVisibility()
      const idle = useIdle({ timeoutMs: 5000 })
      const countdown = useCountdown({ durationMs: 10_000, intervalMs: 1000 })
      const crossTab = useCrossTabState('sh-contract-tab', { defaultValue: 'alpha' })
      const share = useShare({ resetDelayMs: 0 })
      const printEl = ref<HTMLDivElement | null>(null)
      const print = usePrintSection(printEl)
      const throttleCount = ref(0)
      const throttled = useThrottledCallback(() => { throttleCount.value += 1 }, { intervalMs: 100 })
      const blob = ref<Blob | null>(null)
      const objectUrl = useObjectUrl(blob)
      const speech = useSpeechSynthesis({ lang: 'uk-UA' })
      const dictation = useDictation({ lang: 'uk-UA' })

      return () => {
        const t = table.state.value
        const s = scroll.value
        const d = dictation.state.value
        return h('div', [
          h('button', { type: 'button', 'data-sh': 'dirty-toggle', onClick: () => unsaved.setDirty(!unsaved.state.value.dirty) }, 'Dirty'),
          h('output', { 'data-sh': 'dirty' }, String(unsaved.state.value.dirty)),
          h('button', { type: 'button', 'data-sh': 'leave', onClick: () => { void unsaved.guardNavigation(env.navigate) } }, 'Leave'),

          h('output', { 'data-sh': 'draft-has' }, String(draft.state.value.hasDraft)),
          h('output', { 'data-sh': 'draft-title' }, restoredTitle.value),
          h('button', { type: 'button', 'data-sh': 'draft-restore', onClick: () => { restoredTitle.value = draft.restore()?.title ?? '' } }, 'Restore'),
          h('button', { type: 'button', 'data-sh': 'draft-save', onClick: () => { draft.save({ title: 'Геометрія', password: 'secret' }) } }, 'Save'),
          h('button', { type: 'button', 'data-sh': 'draft-clear', onClick: () => draft.clear() }, 'Clear'),

          h('button', { type: 'button', 'data-sh': 'action-run', onClick: () => { void action.run() } }, 'Run'),
          h('button', { type: 'button', 'data-sh': 'action-cancel', onClick: () => action.cancel() }, 'Cancel'),
          h('output', { 'data-sh': 'action-status' }, action.state.value.status),
          h('output', { 'data-sh': 'action-count' }, String(action.state.value.runCount)),

          h('button', { type: 'button', 'data-sh': 'loading-on', onClick: () => { loading.value = true } }, 'Load'),
          h('button', { type: 'button', 'data-sh': 'loading-off', onClick: () => { loading.value = false } }, 'Done'),
          h('output', { 'data-sh': 'spinner-visible' }, String(spinnerVisible.value)),

          h('button', { type: 'button', 'data-sh': 'undo-push', onClick: () => { step.value += 1; undo.set(`v${step.value}`, { group: false }) } }, 'Push'),
          h('button', { type: 'button', 'data-sh': 'undo-btn', onClick: () => { undo.undo() } }, 'Undo'),
          h('button', { type: 'button', 'data-sh': 'redo-btn', onClick: () => { undo.redo() } }, 'Redo'),
          h('output', { 'data-sh': 'undo-value' }, undo.state.value.value),

          h('output', { 'data-sh': 'table-state' }, `${t.sort?.column ?? 'none'}:${t.sort?.direction ?? 'none'}:${t.page}:${t.pageSize}`),
          h('button', { type: 'button', 'data-sh': 'table-sort', onClick: () => table.toggleSort('name') }, 'Sort'),
          h('button', { type: 'button', 'data-sh': 'table-sync', onClick: () => table.syncFromLocation() }, 'Sync'),

          h('output', { 'data-sh': 'net-quality' }, net.value.quality),
          h('div', { ref: viewportEl, 'data-sh': 'viewport-box' }, 'Box'),
          h('output', { 'data-sh': 'in-view' }, String(viewport.value.inView)),

          h('div', { ref: scrollerEl, 'data-sh': 'scroller' }, 'Scroll'),
          h('output', { 'data-sh': 'scroll-info' }, `${s.y}:${s.directionY}`),
          h('output', { 'data-sh': 'page-scroll' }, `${pageScroll.value.y}:${pageScroll.value.directionY}`),
          h('output', { 'data-sh': 'missing-scroll' }, `${missingScroll.value.y}:${missingScroll.value.directionY}`),

          h('div', { ref: fsEl, 'data-sh': 'fs-box' }, 'FS'),
          h('button', { type: 'button', 'data-sh': 'fs-toggle', onClick: () => { void fullscreen.toggle() } }, 'FS Toggle'),
          h('output', { 'data-sh': 'fs-state' }, String(fullscreen.state.value.isFullscreen)),

          h('output', { 'data-sh': 'visibility' }, visibility.value.state),
          h('output', { 'data-sh': 'idle' }, String(idle.state.value.idle)),

          h('button', { type: 'button', 'data-sh': 'countdown-start', onClick: () => countdown.start() }, 'Start'),
          h('output', { 'data-sh': 'countdown-ms' }, String(countdown.state.value.remainingMs)),

          h('button', { type: 'button', 'data-sh': 'tab-set', onClick: () => crossTab.set('beta') }, 'Set'),
          h('output', { 'data-sh': 'tab-value' }, crossTab.state.value.value),

          h('button', { type: 'button', 'data-sh': 'share-btn', onClick: () => { void share.share({ title: 'Course', url: 'https://umstack.dev' }) } }, 'Share'),
          h('output', { 'data-sh': 'share-status' }, share.state.value.status),

          h('div', { ref: printEl, 'data-sh': 'print-area' }, 'Invoice'),
          h('button', { type: 'button', 'data-sh': 'print-btn', onClick: () => { print.print() } }, 'Print'),

          h('button', { type: 'button', 'data-sh': 'throttle-btn', onClick: () => throttled.call() }, 'Throttle'),
          h('output', { 'data-sh': 'throttle-count' }, String(throttleCount.value)),

          h('button', { type: 'button', 'data-sh': 'blob-set', onClick: () => { blob.value = new Blob(['img']) } }, 'Set Blob'),
          h('button', { type: 'button', 'data-sh': 'blob-clear', onClick: () => { blob.value = null } }, 'Clear Blob'),
          h('output', { 'data-sh': 'blob-url' }, objectUrl.value ?? 'none'),

          h('output', { 'data-sh': 'speech-status' }, speech.state.value.status),
          h('button', { type: 'button', 'data-sh': 'speech-speak', onClick: () => { speech.speak('Привіт') } }, 'Speak'),

          h('output', { 'data-sh': 'dictation-status' }, `${d.status}:${d.onDevice}`),
          h('button', { type: 'button', 'data-sh': 'dictation-start', onClick: () => { dictation.start() } }, 'Start Dictation'),
          h('button', { type: 'button', 'data-sh': 'dictation-stop', onClick: () => dictation.stop() }, 'Stop Dictation'),
          h('output', { 'data-sh': 'dictation-text' }, d.transcript),
          h('button', { type: 'button', 'data-sh': 'dictation-allow', onClick: () => dictation.acknowledgeDisclosure() }, 'Allow'),
        ])
      }
    },
  }
}

stateHooksContract('Vue', (host, env) => {
  const app = createApp(createDemoComponent(env))
  app.mount(host)
  return { flush: nextTick, destroy: () => app.unmount() }
})

it('renders the server state first and reads the browser only after mounting', async () => {
  localStorage.setItem('hydration', JSON.stringify({ version: 1, savedAt: Date.now(), data: { title: 'A' } }))
  history.replaceState(null, '', '?page=3')
  // Rendering to a string never runs `onMounted`, like the first render of a page that hydrates.
  const html = await renderToString(createSSRApp({
    setup() {
      const draft = useFormDraft({ key: 'hydration' })
      const table = useTableUrlState()
      return () => h('p', `${draft.state.value.hasDraft} ${table.state.value.page}`)
    },
  }))
  localStorage.clear()
  history.replaceState(null, '', location.pathname)
  expect(html).toBe('<p>false 1</p>')
})

it('renders all 20 state hooks safely during Vue SSR', async () => {
  const app = createSSRApp(createDemoComponent({ runAsyncAction: async () => 'ok', navigate: () => {} }))
  const html = await renderToString(app)
  expect(html).toContain('data-sh="dirty">false<')
  expect(html).toContain('data-sh="net-quality">unknown<')
  expect(html).toContain('data-sh="visibility">visible<')
  expect(html).toContain('data-sh="blob-url">none<')
})
