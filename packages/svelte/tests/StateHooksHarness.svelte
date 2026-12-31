<script lang="ts">
  import type { StateHooksContractEnv } from '../../core/test-support/state-hooks-contract.js'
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

  let { env }: { env: StateHooksContractEnv } = $props()

  const unsaved = useUnsavedChanges()
  const draft = useFormDraft<{ title: string; password?: string }>({ key: 'sh-contract-draft', version: 1 })
  let restoredTitle = $state('')
  const action = useAsyncAction((): Promise<string> => env.runAsyncAction(action.signal()))
  let loading = $state(false)
  const spinnerVisible = useDelayedLoading(() => loading, { delayMs: 200, minDurationMs: 400 })
  let step = $state(0)
  const undo = useUndoRedo('v0', { groupWindowMs: 0 })
  const table = useTableUrlState({ sortableColumns: ['name', 'credits'], pageSizes: [10, 20] })
  const net = useNetworkStatus()
  const viewport = useInViewport()
  const scroll = useScrollPosition()
  const pageScroll = useScrollPosition()
  const missingScroll = useScrollPosition(() => undefined)
  const fullscreen = useFullscreen()
  const visibility = usePageVisibility()
  const idle = useIdle({ timeoutMs: 5000 })
  const countdown = useCountdown({ durationMs: 10_000, intervalMs: 1000 })
  const crossTab = useCrossTabState('sh-contract-tab', { defaultValue: 'alpha' })
  const share = useShare({ resetDelayMs: 0 })
  const print = usePrintSection()
  let throttleCount = $state(0)
  const throttled = useThrottledCallback(() => { throttleCount += 1 }, { intervalMs: 100 })
  let blob = $state.raw<Blob | null>(null)
  const objectUrl = useObjectUrl(() => blob)
  const speech = useSpeechSynthesis({ lang: 'uk-UA' })
  const dictation = useDictation({ lang: 'uk-UA' })
</script>

<div>
  <button type="button" data-sh="dirty-toggle" onclick={() => unsaved.setDirty(!$unsaved.dirty)}>Dirty</button>
  <output data-sh="dirty">{String($unsaved.dirty)}</output>
  <button type="button" data-sh="leave" onclick={() => { void unsaved.guardNavigation(env.navigate) }}>Leave</button>

  <output data-sh="draft-has">{String($draft.hasDraft)}</output>
  <output data-sh="draft-title">{restoredTitle}</output>
  <button type="button" data-sh="draft-restore" onclick={() => { restoredTitle = draft.restore()?.title ?? '' }}>Restore</button>
  <button type="button" data-sh="draft-save" onclick={() => { draft.save({ title: 'Геометрія', password: 'secret' }) }}>Save</button>
  <button type="button" data-sh="draft-clear" onclick={() => draft.clear()}>Clear</button>

  <button type="button" data-sh="action-run" onclick={() => { void action.run() }}>Run</button>
  <button type="button" data-sh="action-cancel" onclick={() => action.cancel()}>Cancel</button>
  <output data-sh="action-status">{$action.status}</output>
  <output data-sh="action-count">{String($action.runCount)}</output>

  <button type="button" data-sh="loading-on" onclick={() => { loading = true }}>Load</button>
  <button type="button" data-sh="loading-off" onclick={() => { loading = false }}>Done</button>
  <output data-sh="spinner-visible">{String($spinnerVisible)}</output>

  <button type="button" data-sh="undo-push" onclick={() => { step += 1; undo.set(`v${step}`, { group: false }) }}>Push</button>
  <button type="button" data-sh="undo-btn" onclick={() => { undo.undo() }}>Undo</button>
  <button type="button" data-sh="redo-btn" onclick={() => { undo.redo() }}>Redo</button>
  <output data-sh="undo-value">{$undo.value}</output>

  <output data-sh="table-state">{`${$table.sort?.column ?? 'none'}:${$table.sort?.direction ?? 'none'}:${$table.page}:${$table.pageSize}`}</output>
  <button type="button" data-sh="table-sort" onclick={() => table.toggleSort('name')}>Sort</button>
  <button type="button" data-sh="table-sync" onclick={() => table.syncFromLocation()}>Sync</button>

  <output data-sh="net-quality">{$net.quality}</output>
  <div {@attach viewport.attach} data-sh="viewport-box">Box</div>
  <output data-sh="in-view">{String($viewport.inView)}</output>

  <div {@attach scroll.attach} data-sh="scroller">Scroll</div>
  <output data-sh="scroll-info">{`${$scroll.y}:${$scroll.directionY}`}</output>
  <output data-sh="page-scroll">{`${$pageScroll.y}:${$pageScroll.directionY}`}</output>
  <output data-sh="missing-scroll">{`${$missingScroll.y}:${$missingScroll.directionY}`}</output>

  <div {@attach fullscreen.attach} data-sh="fs-box">FS</div>
  <button type="button" data-sh="fs-toggle" onclick={() => { void fullscreen.toggle() }}>FS Toggle</button>
  <output data-sh="fs-state">{String($fullscreen.isFullscreen)}</output>

  <output data-sh="visibility">{$visibility.state}</output>
  <output data-sh="idle">{String($idle.idle)}</output>

  <button type="button" data-sh="countdown-start" onclick={() => countdown.start()}>Start</button>
  <output data-sh="countdown-ms">{String($countdown.remainingMs)}</output>

  <button type="button" data-sh="tab-set" onclick={() => crossTab.set('beta')}>Set</button>
  <output data-sh="tab-value">{$crossTab.value}</output>

  <button type="button" data-sh="share-btn" onclick={() => { void share.share({ title: 'Course', url: 'https://umstack.dev' }) }}>Share</button>
  <output data-sh="share-status">{$share.status}</output>

  <div {@attach print.attach} data-sh="print-area">Invoice</div>
  <button type="button" data-sh="print-btn" onclick={() => { print.print() }}>Print</button>

  <button type="button" data-sh="throttle-btn" onclick={() => throttled.call()}>Throttle</button>
  <output data-sh="throttle-count">{String(throttleCount)}</output>

  <button type="button" data-sh="blob-set" onclick={() => { blob = new Blob(['img']) }}>Set Blob</button>
  <button type="button" data-sh="blob-clear" onclick={() => { blob = null }}>Clear Blob</button>
  <output data-sh="blob-url">{$objectUrl ?? 'none'}</output>

  <output data-sh="speech-status">{$speech.status}</output>
  <button type="button" data-sh="speech-speak" onclick={() => { speech.speak('Привіт') }}>Speak</button>

  <output data-sh="dictation-status">{`${$dictation.status}:${$dictation.onDevice}`}</output>
  <button type="button" data-sh="dictation-start" onclick={() => { dictation.start() }}>Start Dictation</button>
  <button type="button" data-sh="dictation-stop" onclick={() => dictation.stop()}>Stop Dictation</button>
  <output data-sh="dictation-text">{$dictation.transcript}</output>
  <button type="button" data-sh="dictation-allow" onclick={() => dictation.acknowledgeDisclosure()}>Allow</button>
</div>
