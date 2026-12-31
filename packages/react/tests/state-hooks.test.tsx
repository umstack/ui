import { act, StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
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

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

function StateHooksDemo({ env }: { env: StateHooksContractEnv }) {
  const unsaved = useUnsavedChanges()
  const draft = useFormDraft<{ title: string; password?: string }>({ key: 'sh-contract-draft', version: 1 })
  const [restoredTitle, setRestoredTitle] = useState('')
  const action = useAsyncAction((): Promise<string> => env.runAsyncAction(action.signal()))
  const [loading, setLoading] = useState(false)
  const spinnerVisible = useDelayedLoading(loading, { delayMs: 200, minDurationMs: 400 })
  const [step, setStep] = useState(0)
  const undo = useUndoRedo('v0', { groupWindowMs: 0 })
  const table = useTableUrlState({ sortableColumns: ['name', 'credits'], pageSizes: [10, 20] })
  const net = useNetworkStatus()
  const viewport = useInViewport<HTMLDivElement>()
  const scroll = useScrollPosition<HTMLDivElement>()
  const pageScroll = useScrollPosition()
  const missingScroll = useScrollPosition({ target: null })
  const fullscreen = useFullscreen<HTMLDivElement>()
  const visibility = usePageVisibility()
  const idle = useIdle({ timeoutMs: 5000 })
  const countdown = useCountdown({ durationMs: 10_000, intervalMs: 1000 })
  const crossTab = useCrossTabState('sh-contract-tab', { defaultValue: 'alpha' })
  const share = useShare({ resetDelayMs: 0 })
  const print = usePrintSection<HTMLDivElement>()
  const [throttleCount, setThrottleCount] = useState(0)
  const throttled = useThrottledCallback(() => setThrottleCount(c => c + 1), { intervalMs: 100 })
  const [blob, setBlob] = useState<Blob | null>(null)
  const objectUrl = useObjectUrl(blob)
  const speech = useSpeechSynthesis({ lang: 'uk-UA' })
  const dictation = useDictation({ lang: 'uk-UA' })

  return (
    <div>
      <button type="button" data-sh="dirty-toggle" onClick={() => unsaved.setDirty(!unsaved.dirty)}>Dirty</button>
      <output data-sh="dirty">{String(unsaved.dirty)}</output>
      <button type="button" data-sh="leave" onClick={() => { void unsaved.guardNavigation(env.navigate) }}>Leave</button>

      <output data-sh="draft-has">{String(draft.hasDraft)}</output>
      <output data-sh="draft-title">{restoredTitle}</output>
      <button type="button" data-sh="draft-restore" onClick={() => setRestoredTitle(draft.restore()?.title ?? '')}>Restore</button>
      <button type="button" data-sh="draft-save" onClick={() => draft.save({ title: 'Геометрія', password: 'secret' })}>Save</button>
      <button type="button" data-sh="draft-clear" onClick={() => draft.clear()}>Clear</button>

      <button type="button" data-sh="action-run" onClick={() => { void action.run() }}>Run</button>
      <button type="button" data-sh="action-cancel" onClick={() => action.cancel()}>Cancel</button>
      <output data-sh="action-status">{action.status}</output>
      <output data-sh="action-count">{String(action.runCount)}</output>

      <button type="button" data-sh="loading-on" onClick={() => setLoading(true)}>Load</button>
      <button type="button" data-sh="loading-off" onClick={() => setLoading(false)}>Done</button>
      <output data-sh="spinner-visible">{String(spinnerVisible)}</output>

      <button
        type="button"
        data-sh="undo-push"
        onClick={() => {
          const next = step + 1
          setStep(next)
          undo.set(`v${next}`, { group: false })
        }}
      >
        Push
      </button>
      <button type="button" data-sh="undo-btn" onClick={() => undo.undo()}>Undo</button>
      <button type="button" data-sh="redo-btn" onClick={() => undo.redo()}>Redo</button>
      <output data-sh="undo-value">{undo.value}</output>

      <output data-sh="table-state">
        {`${table.sort?.column ?? 'none'}:${table.sort?.direction ?? 'none'}:${table.page}:${table.pageSize}`}
      </output>
      <button type="button" data-sh="table-sort" onClick={() => table.toggleSort('name')}>Sort</button>
      <button type="button" data-sh="table-sync" onClick={() => table.syncFromLocation()}>Sync</button>

      <output data-sh="net-quality">{net.quality}</output>
      <div ref={viewport.ref} data-sh="viewport-box">Box</div>
      <output data-sh="in-view">{String(viewport.inView)}</output>

      <div ref={scroll.ref} data-sh="scroller">Scroll</div>
      <output data-sh="scroll-info">{`${scroll.y}:${scroll.directionY}`}</output>
      <output data-sh="page-scroll">{`${pageScroll.y}:${pageScroll.directionY}`}</output>
      <output data-sh="missing-scroll">{`${missingScroll.y}:${missingScroll.directionY}`}</output>

      <div ref={fullscreen.ref} data-sh="fs-box">FS</div>
      <button type="button" data-sh="fs-toggle" onClick={() => { void fullscreen.toggle() }}>FS Toggle</button>
      <output data-sh="fs-state">{String(fullscreen.isFullscreen)}</output>

      <output data-sh="visibility">{visibility.state}</output>
      <output data-sh="idle">{String(idle.idle)}</output>

      <button type="button" data-sh="countdown-start" onClick={() => countdown.start()}>Start</button>
      <output data-sh="countdown-ms">{String(countdown.remainingMs)}</output>

      <button type="button" data-sh="tab-set" onClick={() => crossTab.set('beta')}>Set</button>
      <output data-sh="tab-value">{crossTab.value}</output>

      <button type="button" data-sh="share-btn" onClick={() => { void share.share({ title: 'Course', url: 'https://umstack.dev' }) }}>Share</button>
      <output data-sh="share-status">{share.status}</output>

      <div ref={print.ref} data-sh="print-area">Invoice</div>
      <button type="button" data-sh="print-btn" onClick={() => print.print()}>Print</button>

      <button type="button" data-sh="throttle-btn" onClick={() => throttled.call()}>Throttle</button>
      <output data-sh="throttle-count">{String(throttleCount)}</output>

      <button type="button" data-sh="blob-set" onClick={() => setBlob(new Blob(['img']))}>Set Blob</button>
      <button type="button" data-sh="blob-clear" onClick={() => setBlob(null)}>Clear Blob</button>
      <output data-sh="blob-url">{objectUrl ?? 'none'}</output>

      <output data-sh="speech-status">{speech.status}</output>
      <button type="button" data-sh="speech-speak" onClick={() => speech.speak('Привіт')}>Speak</button>

      <output data-sh="dictation-status">{`${dictation.status}:${dictation.onDevice}`}</output>
      <button type="button" data-sh="dictation-start" onClick={() => dictation.start()}>Start Dictation</button>
      <button type="button" data-sh="dictation-stop" onClick={() => dictation.stop()}>Stop Dictation</button>
      <output data-sh="dictation-text">{dictation.transcript}</output>
      <button type="button" data-sh="dictation-allow" onClick={() => dictation.acknowledgeDisclosure()}>Allow</button>
    </div>
  )
}

stateHooksContract('React', async (host, env) => {
  const root = createRoot(host)
  await runAct(async () => {
    root.render(
      <StrictMode>
        <StateHooksDemo env={env} />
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

it('renders the server state first and reads the browser only after mounting', () => {
  localStorage.setItem('hydration', JSON.stringify({ version: 1, savedAt: Date.now(), data: { title: 'A' } }))
  history.replaceState(null, '', '?page=3')
  function Probe() {
    return <p>{String(useFormDraft({ key: 'hydration' }).hasDraft)} {String(useTableUrlState().page)}</p>
  }
  // Rendering to a string never runs effects, like the first render of a page that hydrates.
  const html = renderToString(<Probe />)
  localStorage.clear()
  history.replaceState(null, '', location.pathname)
  expect(html.replaceAll('<!-- -->', '')).toBe('<p>false 1</p>')
})

it('renders all 20 state hooks safely during React SSR', () => {
  const html = renderToString(<StateHooksDemo env={{ runAsyncAction: async () => 'ok', navigate: () => {} }} />)
  expect(html).toContain('data-sh="dirty">false<')
  expect(html).toContain('data-sh="net-quality">unknown<')
  expect(html).toContain('data-sh="visibility">visible<')
  expect(html).toContain('data-sh="blob-url">none<')
  expect(html).toContain('data-sh="speech-status">unavailable<')
})

it('stops following the scroll box when it leaves the page, and applies changed options', async () => {
  const options: (IntersectionObserverInit | undefined)[] = []
  vi.stubGlobal('IntersectionObserver', class {
    constructor(_callback: IntersectionObserverCallback, init?: IntersectionObserverInit) { options.push(init) }
    observe() {}
    disconnect() {}
  })
  vi.stubGlobal('scrollY', 60)
  localStorage.setItem('person-draft:b', JSON.stringify({ version: 1, savedAt: Date.now(), data: { title: 'B' } }))
  function Demo({ box, threshold, scope }: { box: boolean; threshold: number[]; scope: string }) {
    const scroll = useScrollPosition<HTMLDivElement>()
    const viewport = useInViewport<HTMLDivElement>({ threshold })
    const draft = useFormDraft<{ title: string }>({ key: 'person-draft', scope })
    return (
      <div ref={viewport.ref}>
        {box && <div ref={scroll.ref}>Scroll</div>}
        <output>{`${scroll.y} ${draft.hasDraft}`}</output>
      </div>
    )
  }
  const host = document.createElement('div')
  const root = createRoot(host)
  try {
    await runAct(() => root.render(<Demo box threshold={[0.5]} scope="a" />))
    expect(host.querySelector('output')!.textContent).toBe('0 false')
    const observers = options.length
    await runAct(() => root.render(<Demo box threshold={[0.5]} scope="a" />))
    expect(options).toHaveLength(observers)
    await runAct(() => root.render(<Demo box={false} threshold={[0.9]} scope="b" />))
    expect(host.querySelector('output')!.textContent).toBe('0 true')
    expect(options.at(-1)?.threshold).toEqual([0.9])
  } finally {
    await runAct(() => root.unmount())
    vi.unstubAllGlobals()
    localStorage.clear()
  }
})
