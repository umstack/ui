import { createRoot, on, type Handle } from '@remix-run/component'
import { stateHooksContract, type StateHooksContractEnv } from '../../../core/test-support/state-hooks-contract.js'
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
} from '../hooks.js'

function StateHooksExample(handle: Handle<{ env: StateHooksContractEnv }>) {
  const unsaved = useUnsavedChanges(handle)
  const draft = useFormDraft<{ title: string; password?: string }>(handle, { key: 'sh-contract-draft', version: 1 })
  let restoredTitle = ''
  const action = useAsyncAction(handle, (): Promise<string> => handle.props.env.runAsyncAction(action.signal()))
  let loading = false
  const spinnerVisible = useDelayedLoading(handle, () => loading, { delayMs: 200, minDurationMs: 400 })
  let step = 0
  const undo = useUndoRedo(handle, 'v0', { groupWindowMs: 0 })
  const table = useTableUrlState(handle, { sortableColumns: ['name', 'credits'], pageSizes: [10, 20] })
  const net = useNetworkStatus(handle)
  const viewport = useInViewport(handle)
  const scroll = useScrollPosition(handle)
  const pageScroll = useScrollPosition(handle)
  const missingScroll = useScrollPosition(handle, { target: () => undefined })
  const fullscreen = useFullscreen(handle)
  const visibility = usePageVisibility(handle)
  const idle = useIdle(handle, { timeoutMs: 5000 })
  const countdown = useCountdown(handle, { durationMs: 10_000, intervalMs: 1000 })
  const crossTab = useCrossTabState(handle, 'sh-contract-tab', { defaultValue: 'alpha' })
  const share = useShare(handle, { resetDelayMs: 0 })
  const print = usePrintSection(handle)
  let throttleCount = 0
  const throttled = useThrottledCallback(handle, () => {
    throttleCount += 1
    void handle.update()
  }, { intervalMs: 100 })
  let blob: Blob | null = null
  const objectUrl = useObjectUrl(handle, () => blob)
  const speech = useSpeechSynthesis(handle, { lang: 'uk-UA' })
  const dictation = useDictation(handle, { lang: 'uk-UA' })

  return () => {
    const t = table.state()
    const s = scroll.state()
    const d = dictation.state()
    return (
      <div>
        <button type="button" data-sh="dirty-toggle" mix={on('click', () => unsaved.setDirty(!unsaved.state().dirty))}>Dirty</button>
        <output data-sh="dirty">{String(unsaved.state().dirty)}</output>
        <button type="button" data-sh="leave" mix={on('click', () => { void unsaved.guardNavigation(handle.props.env.navigate) })}>Leave</button>

        <output data-sh="draft-has">{String(draft.state().hasDraft)}</output>
        <output data-sh="draft-title">{restoredTitle}</output>
        <button type="button" data-sh="draft-restore" mix={on('click', () => { restoredTitle = draft.restore()?.title ?? ''; void handle.update() })}>Restore</button>
        <button type="button" data-sh="draft-save" mix={on('click', () => { draft.save({ title: 'Геометрія', password: 'secret' }) })}>Save</button>
        <button type="button" data-sh="draft-clear" mix={on('click', () => draft.clear())}>Clear</button>

        <button type="button" data-sh="action-run" mix={on('click', () => { void action.run() })}>Run</button>
        <button type="button" data-sh="action-cancel" mix={on('click', () => action.cancel())}>Cancel</button>
        <output data-sh="action-status">{action.state().status}</output>
        <output data-sh="action-count">{String(action.state().runCount)}</output>

        <button type="button" data-sh="loading-on" mix={on('click', () => { loading = true; void handle.update() })}>Load</button>
        <button type="button" data-sh="loading-off" mix={on('click', () => { loading = false; void handle.update() })}>Done</button>
        <output data-sh="spinner-visible">{String(spinnerVisible())}</output>

        <button type="button" data-sh="undo-push" mix={on('click', () => { step += 1; undo.set(`v${step}`, { group: false }) })}>Push</button>
        <button type="button" data-sh="undo-btn" mix={on('click', () => { undo.undo() })}>Undo</button>
        <button type="button" data-sh="redo-btn" mix={on('click', () => { undo.redo() })}>Redo</button>
        <output data-sh="undo-value">{undo.state().value}</output>

        <output data-sh="table-state">{`${t.sort?.column ?? 'none'}:${t.sort?.direction ?? 'none'}:${t.page}:${t.pageSize}`}</output>
        <button type="button" data-sh="table-sort" mix={on('click', () => table.toggleSort('name'))}>Sort</button>
        <button type="button" data-sh="table-sync" mix={on('click', () => table.syncFromLocation())}>Sync</button>

        <output data-sh="net-quality">{net().quality}</output>
        <div mix={viewport.mix} data-sh="viewport-box">Box</div>
        <output data-sh="in-view">{String(viewport.state().inView)}</output>

        <div mix={scroll.mix} data-sh="scroller">Scroll</div>
        <output data-sh="scroll-info">{`${s.y}:${s.directionY}`}</output>
        <output data-sh="page-scroll">{`${pageScroll.state().y}:${pageScroll.state().directionY}`}</output>
        <output data-sh="missing-scroll">{`${missingScroll.state().y}:${missingScroll.state().directionY}`}</output>

        <div mix={fullscreen.mix} data-sh="fs-box">FS</div>
        <button type="button" data-sh="fs-toggle" mix={on('click', () => { void fullscreen.toggle() })}>FS Toggle</button>
        <output data-sh="fs-state">{String(fullscreen.state().isFullscreen)}</output>

        <output data-sh="visibility">{visibility().state}</output>
        <output data-sh="idle">{String(idle.state().idle)}</output>

        <button type="button" data-sh="countdown-start" mix={on('click', () => countdown.start())}>Start</button>
        <output data-sh="countdown-ms">{String(countdown.state().remainingMs)}</output>

        <button type="button" data-sh="tab-set" mix={on('click', () => crossTab.set('beta'))}>Set</button>
        <output data-sh="tab-value">{crossTab.state().value}</output>

        <button type="button" data-sh="share-btn" mix={on('click', () => { void share.share({ title: 'Course', url: 'https://umstack.dev' }) })}>Share</button>
        <output data-sh="share-status">{share.state().status}</output>

        <div mix={print.mix} data-sh="print-area">Invoice</div>
        <button type="button" data-sh="print-btn" mix={on('click', () => { print.print() })}>Print</button>

        <button type="button" data-sh="throttle-btn" mix={on('click', () => throttled.call())}>Throttle</button>
        <output data-sh="throttle-count">{String(throttleCount)}</output>

        <button type="button" data-sh="blob-set" mix={on('click', () => { blob = new Blob(['img']); void handle.update() })}>Set Blob</button>
        <button type="button" data-sh="blob-clear" mix={on('click', () => { blob = null; void handle.update() })}>Clear Blob</button>
        <output data-sh="blob-url">{objectUrl() ?? 'none'}</output>

        <output data-sh="speech-status">{speech.state().status}</output>
        <button type="button" data-sh="speech-speak" mix={on('click', () => { speech.speak('Привіт') })}>Speak</button>

        <output data-sh="dictation-status">{`${d.status}:${d.onDevice}`}</output>
        <button type="button" data-sh="dictation-start" mix={on('click', () => { dictation.start() })}>Start Dictation</button>
        <button type="button" data-sh="dictation-stop" mix={on('click', () => dictation.stop())}>Stop Dictation</button>
        <output data-sh="dictation-text">{d.transcript}</output>
        <button type="button" data-sh="dictation-allow" mix={on('click', () => dictation.acknowledgeDisclosure())}>Allow</button>
      </div>
    )
  }
}

stateHooksContract('Remix', (host, env) => {
  const root = createRoot(host)
  root.render(<StateHooksExample env={env} />)
  root.flush()
  return {
    flush: async () => {
      await Promise.resolve()
      root.flush()
      await Promise.resolve()
      root.flush()
    },
    destroy: () => {
      root.dispose()
    },
  }
})
