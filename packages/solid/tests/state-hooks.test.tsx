import { createRoot, createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { expect, it, vi } from 'vitest'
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

function StateHooksExample(props: { env: StateHooksContractEnv }) {
  const unsaved = useUnsavedChanges()
  const draft = useFormDraft<{ title: string; password?: string }>({ key: 'sh-contract-draft', version: 1 })
  const [restoredTitle, setRestoredTitle] = createSignal('')
  const action = useAsyncAction((): Promise<string> => props.env.runAsyncAction(action.signal()))
  const [loading, setLoading] = createSignal(false)
  const spinnerVisible = useDelayedLoading(loading, { delayMs: 200, minDurationMs: 400 })
  let step = 0
  const undo = useUndoRedo('v0', { groupWindowMs: 0 })
  const table = useTableUrlState({ sortableColumns: ['name', 'credits'], pageSizes: [10, 20] })
  const net = useNetworkStatus()
  const [viewportEl, setViewportEl] = createSignal<HTMLDivElement | undefined>(undefined)
  const viewport = useInViewport(viewportEl)
  const [scrollerEl, setScrollerEl] = createSignal<HTMLDivElement | undefined>(undefined)
  const scroll = useScrollPosition(scrollerEl)
  const pageScroll = useScrollPosition()
  const missingScroll = useScrollPosition(() => undefined)
  const [fsEl, setFsEl] = createSignal<HTMLDivElement | undefined>(undefined)
  const fullscreen = useFullscreen(fsEl)
  const visibility = usePageVisibility()
  const idle = useIdle({ timeoutMs: 5000 })
  const countdown = useCountdown({ durationMs: 10_000, intervalMs: 1000 })
  const crossTab = useCrossTabState('sh-contract-tab', { defaultValue: 'alpha' })
  const share = useShare({ resetDelayMs: 0 })
  const [printEl, setPrintEl] = createSignal<HTMLDivElement | undefined>(undefined)
  const print = usePrintSection(printEl)
  const [throttleCount, setThrottleCount] = createSignal(0)
  const throttled = useThrottledCallback(() => setThrottleCount(c => c + 1), { intervalMs: 100 })
  const [blob, setBlob] = createSignal<Blob | null>(null)
  const objectUrl = useObjectUrl(blob)
  const speech = useSpeechSynthesis({ lang: 'uk-UA' })
  const dictation = useDictation({ lang: 'uk-UA' })

  return (
    <div>
      <button type="button" data-sh="dirty-toggle" onClick={() => unsaved.setDirty(!unsaved.state().dirty)}>Dirty</button>
      <output data-sh="dirty">{String(unsaved.state().dirty)}</output>
      <button type="button" data-sh="leave" onClick={() => { void unsaved.guardNavigation(props.env.navigate) }}>Leave</button>

      <output data-sh="draft-has">{String(draft.state().hasDraft)}</output>
      <output data-sh="draft-title">{restoredTitle()}</output>
      <button type="button" data-sh="draft-restore" onClick={() => setRestoredTitle(draft.restore()?.title ?? '')}>Restore</button>
      <button type="button" data-sh="draft-save" onClick={() => draft.save({ title: 'Геометрія', password: 'secret' })}>Save</button>
      <button type="button" data-sh="draft-clear" onClick={() => draft.clear()}>Clear</button>

      <button type="button" data-sh="action-run" onClick={() => { void action.run() }}>Run</button>
      <button type="button" data-sh="action-cancel" onClick={() => action.cancel()}>Cancel</button>
      <output data-sh="action-status">{action.state().status}</output>
      <output data-sh="action-count">{String(action.state().runCount)}</output>

      <button type="button" data-sh="loading-on" onClick={() => setLoading(true)}>Load</button>
      <button type="button" data-sh="loading-off" onClick={() => setLoading(false)}>Done</button>
      <output data-sh="spinner-visible">{String(spinnerVisible())}</output>

      <button type="button" data-sh="undo-push" onClick={() => { step += 1; undo.set(`v${step}`, { group: false }) }}>Push</button>
      <button type="button" data-sh="undo-btn" onClick={() => undo.undo()}>Undo</button>
      <button type="button" data-sh="redo-btn" onClick={() => undo.redo()}>Redo</button>
      <output data-sh="undo-value">{undo.state().value}</output>

      <output data-sh="table-state">
        {`${table.state().sort?.column ?? 'none'}:${table.state().sort?.direction ?? 'none'}:${table.state().page}:${table.state().pageSize}`}
      </output>
      <button type="button" data-sh="table-sort" onClick={() => table.toggleSort('name')}>Sort</button>
      <button type="button" data-sh="table-sync" onClick={() => table.syncFromLocation()}>Sync</button>

      <output data-sh="net-quality">{net().quality}</output>
      <div ref={setViewportEl} data-sh="viewport-box">Box</div>
      <output data-sh="in-view">{String(viewport().inView)}</output>

      <div ref={setScrollerEl} data-sh="scroller">Scroll</div>
      <output data-sh="scroll-info">{`${scroll().y}:${scroll().directionY}`}</output>
      <output data-sh="page-scroll">{`${pageScroll().y}:${pageScroll().directionY}`}</output>
      <output data-sh="missing-scroll">{`${missingScroll().y}:${missingScroll().directionY}`}</output>

      <div ref={setFsEl} data-sh="fs-box">FS</div>
      <button type="button" data-sh="fs-toggle" onClick={() => { void fullscreen.toggle() }}>FS Toggle</button>
      <output data-sh="fs-state">{String(fullscreen.state().isFullscreen)}</output>

      <output data-sh="visibility">{visibility().state}</output>
      <output data-sh="idle">{String(idle.state().idle)}</output>

      <button type="button" data-sh="countdown-start" onClick={() => countdown.start()}>Start</button>
      <output data-sh="countdown-ms">{String(countdown.state().remainingMs)}</output>

      <button type="button" data-sh="tab-set" onClick={() => crossTab.set('beta')}>Set</button>
      <output data-sh="tab-value">{crossTab.state().value}</output>

      <button type="button" data-sh="share-btn" onClick={() => { void share.share({ title: 'Course', url: 'https://umstack.dev' }) }}>Share</button>
      <output data-sh="share-status">{share.state().status}</output>

      <div ref={setPrintEl} data-sh="print-area">Invoice</div>
      <button type="button" data-sh="print-btn" onClick={() => print.print()}>Print</button>

      <button type="button" data-sh="throttle-btn" onClick={() => throttled.call()}>Throttle</button>
      <output data-sh="throttle-count">{String(throttleCount())}</output>

      <button type="button" data-sh="blob-set" onClick={() => setBlob(new Blob(['img']))}>Set Blob</button>
      <button type="button" data-sh="blob-clear" onClick={() => setBlob(null)}>Clear Blob</button>
      <output data-sh="blob-url">{objectUrl() ?? 'none'}</output>

      <output data-sh="speech-status">{speech.state().status}</output>
      <button type="button" data-sh="speech-speak" onClick={() => speech.speak('Привіт')}>Speak</button>

      <output data-sh="dictation-status">{`${dictation.state().status}:${dictation.state().onDevice}`}</output>
      <button type="button" data-sh="dictation-start" onClick={() => dictation.start()}>Start Dictation</button>
      <button type="button" data-sh="dictation-stop" onClick={() => dictation.stop()}>Stop Dictation</button>
      <output data-sh="dictation-text">{dictation.state().transcript}</output>
      <button type="button" data-sh="dictation-allow" onClick={() => dictation.acknowledgeDisclosure()}>Allow</button>
    </div>
  )
}

stateHooksContract('Solid', (host, env) => ({
  destroy: render(() => <StateHooksExample env={env} />, host),
  flush: async () => {
    flush()
    await Promise.resolve()
    flush()
  },
}))

it('is safe to initialize all 20 Solid state hooks during SSR without browser globals', () => {
  vi.stubGlobal('document', undefined)
  vi.stubGlobal('window', undefined)
  try {
    createRoot(dispose => {
      expect(useUnsavedChanges().state().dirty).toBe(false)
      expect(useFormDraft({ key: 'ssr' }).state().hasDraft).toBe(false)
      expect(useAsyncAction(async () => 1).state().status).toBe('idle')
      expect(useDelayedLoading(() => false)()).toBe(false)
      expect(useUndoRedo('a').state().value).toBe('a')
      expect(useTableUrlState().state().page).toBe(1)
      expect(useNetworkStatus()().quality).toBe('unknown')
      expect(useInViewport(() => undefined)().inView).toBe(false)
      expect(useScrollPosition()().y).toBe(0)
      expect(useFullscreen().state().supported).toBe(false)
      expect(usePageVisibility()().visible).toBe(true)
      expect(useIdle().state().idle).toBe(false)
      expect(useCountdown({ durationMs: 5000 }).state().remainingMs).toBe(5000)
      expect(useCrossTabState('ssr', { defaultValue: 'x' }).state().value).toBe('x')
      expect(useShare().state().nativeSupported).toBe(false)
      expect(usePrintSection().state().supported).toBe(false)
      expect(useThrottledCallback(() => {}).pending()).toBe(false)
      expect(useObjectUrl(() => null)()).toBeNull()
      expect(useSpeechSynthesis().state().available).toBe(false)
      expect(useDictation().state().supported).toBe(false)
      dispose()
    })
  } finally {
    vi.unstubAllGlobals()
  }
})

it('renders the server state first and reads the browser only after mounting', () => {
  localStorage.setItem('hydration', JSON.stringify({ version: 1, savedAt: Date.now(), data: { title: 'A' } }))
  window.history.replaceState(null, '', '/?page=4')
  createRoot(dispose => {
    const draft = useFormDraft({ key: 'hydration', version: 1 })
    const table = useTableUrlState()
    const share = useShare()
    expect(draft.state()).toMatchObject({ hasDraft: false, storageStatus: 'unavailable' })
    expect(table.state().page).toBe(1)
    expect(share.state().canCopyFallback).toBe(false)
    flush()
    expect(draft.state().hasDraft).toBe(true)
    expect(table.state().page).toBe(4)
    dispose()
  })
  localStorage.clear()
  window.history.replaceState(null, '', '/')
})

it('stays seen in once mode when the element is replaced', () => {
  const callbacks: IntersectionObserverCallback[] = []
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: IntersectionObserverCallback) { callbacks.push(callback) }
    observe() {}
    disconnect() {}
  })
  const first = document.createElement('div')
  const [element, setElement] = createSignal<Element>(first)
  const { seen, dispose } = createRoot(dispose => ({ seen: useInViewport(element, { once: true }), dispose }))
  flush()
  callbacks[0]!([{ target: first, isIntersecting: true, intersectionRatio: 1 } as unknown as IntersectionObserverEntry], {} as IntersectionObserver)
  flush()
  expect(seen().inView).toBe(true)
  setElement(document.createElement('div'))
  flush()
  expect(seen().inView).toBe(true)
  dispose()
  vi.unstubAllGlobals()
})
