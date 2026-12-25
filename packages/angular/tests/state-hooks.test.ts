import '@angular/compiler'
import {
  Component,
  createComponent,
  createEnvironmentInjector,
  ElementRef,
  inject,
  provideZonelessChangeDetection,
  runInInjectionContext,
  signal,
} from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { expect, it, vi } from 'vitest'
import { stateHooksContract, type StateHooksContractEnv } from '../../core/test-support/state-hooks-contract.js'
import {
  injectAsyncAction,
  injectCountdown,
  injectCrossTabState,
  injectDelayedLoading,
  injectDictation,
  injectFormDraft,
  injectFullscreen,
  injectIdle,
  injectInViewport,
  injectNetworkStatus,
  injectObjectUrl,
  injectPageVisibility,
  injectPrintSection,
  injectScrollPosition,
  injectShare,
  injectSpeechSynthesis,
  injectTableUrlState,
  injectThrottledCallback,
  injectUndoRedo,
  injectUnsavedChanges,
} from '../dist/hooks.js'

let currentEnv: StateHooksContractEnv = { runAsyncAction: async () => 'ok' }

class StateHooksExample {
  private readonly hostRef = inject(ElementRef<HTMLElement>)
  readonly viewportEl = signal<ElementRef<HTMLElement> | undefined>(undefined)
  readonly scrollerEl = signal<ElementRef<HTMLElement> | undefined>(undefined)
  readonly fsEl = signal<ElementRef<HTMLElement> | undefined>(undefined)
  readonly printEl = signal<ElementRef<HTMLElement> | undefined>(undefined)

  readonly unsaved = injectUnsavedChanges()
  readonly draft = injectFormDraft<{ title: string; password?: string }>({ key: 'sh-contract-draft', version: 1 })
  readonly restoredTitle = signal('')
  readonly action = injectAsyncAction(() => currentEnv.runAsyncAction())
  readonly loading = signal(false)
  readonly spinnerVisible = injectDelayedLoading(this.loading, { delayMs: 200, minDurationMs: 400 })
  step = 0
  readonly undo = injectUndoRedo('v0', { groupWindowMs: 0 })
  readonly table = injectTableUrlState({ sortableColumns: ['name', 'credits'], pageSizes: [10, 20] })
  readonly net = injectNetworkStatus()
  readonly viewport = injectInViewport(this.viewportEl)
  readonly scroll = injectScrollPosition(this.scrollerEl)
  readonly fullscreen = injectFullscreen(this.fsEl)
  readonly visibility = injectPageVisibility()
  readonly idle = injectIdle({ timeoutMs: 5000 })
  readonly countdown = injectCountdown({ durationMs: 10_000, intervalMs: 1000 })
  readonly crossTab = injectCrossTabState('sh-contract-tab', { defaultValue: 'alpha' })
  readonly share = injectShare({ resetDelayMs: 0 })
  readonly print = injectPrintSection(this.printEl)
  readonly throttleCount = signal(0)
  readonly throttled = injectThrottledCallback(() => this.throttleCount.update(c => c + 1), { intervalMs: 100 })
  readonly blob = signal<Blob | null>(null)
  readonly objectUrl = injectObjectUrl(this.blob)
  readonly speech = injectSpeechSynthesis({ lang: 'uk-UA' })
  readonly dictation = injectDictation({ lang: 'uk-UA' })

  ngAfterViewInit(): void {
    const root = this.hostRef.nativeElement
    this.viewportEl.set(new ElementRef(root.querySelector<HTMLElement>('[data-sh="viewport-box"]')!))
    this.scrollerEl.set(new ElementRef(root.querySelector<HTMLElement>('[data-sh="scroller"]')!))
    this.fsEl.set(new ElementRef(root.querySelector<HTMLElement>('[data-sh="fs-box"]')!))
    this.printEl.set(new ElementRef(root.querySelector<HTMLElement>('[data-sh="print-area"]')!))
  }

  restoreDraft(): void {
    this.restoredTitle.set(this.draft.restore()?.title ?? '')
  }

  saveDraft(): void {
    this.draft.save({ title: 'Геометрія', password: 'secret' })
  }

  pushUndo(): void {
    this.step += 1
    this.undo.set(`v${this.step}`, { group: false })
  }

  setBlob(): void {
    this.blob.set(new Blob(['img']))
  }

  clearBlob(): void {
    this.blob.set(null)
  }

  tableSummary(): string {
    const t = this.table.state()
    return `${t.sort?.column ?? 'none'}:${t.sort?.direction ?? 'none'}:${t.page}:${t.pageSize}`
  }

  scrollSummary(): string {
    const s = this.scroll()
    return `${s.y}:${s.directionY}`
  }

  dictationSummary(): string {
    const d = this.dictation.state()
    return `${d.status}:${d.onDevice}`
  }
}

Component({
  standalone: true,
  template: `
    <button type="button" data-sh="dirty-toggle" (click)="unsaved.setDirty(!unsaved.state().dirty)">Dirty</button>
    <output data-sh="dirty">{{ unsaved.state().dirty }}</output>

    <output data-sh="draft-has">{{ draft.state().hasDraft }}</output>
    <output data-sh="draft-title">{{ restoredTitle() }}</output>
    <button type="button" data-sh="draft-restore" (click)="restoreDraft()">Restore</button>
    <button type="button" data-sh="draft-save" (click)="saveDraft()">Save</button>

    <button type="button" data-sh="action-run" (click)="action.run()">Run</button>
    <output data-sh="action-status">{{ action.state().status }}</output>
    <output data-sh="action-count">{{ action.state().runCount }}</output>

    <button type="button" data-sh="loading-on" (click)="loading.set(true)">Load</button>
    <button type="button" data-sh="loading-off" (click)="loading.set(false)">Done</button>
    <output data-sh="spinner-visible">{{ spinnerVisible() }}</output>

    <button type="button" data-sh="undo-push" (click)="pushUndo()">Push</button>
    <button type="button" data-sh="undo-btn" (click)="undo.undo()">Undo</button>
    <button type="button" data-sh="redo-btn" (click)="undo.redo()">Redo</button>
    <output data-sh="undo-value">{{ undo.state().value }}</output>

    <output data-sh="table-state">{{ tableSummary() }}</output>
    <button type="button" data-sh="table-sort" (click)="table.toggleSort('name')">Sort</button>

    <output data-sh="net-quality">{{ net().quality }}</output>
    <div data-sh="viewport-box">Box</div>
    <output data-sh="in-view">{{ viewport().inView }}</output>

    <div data-sh="scroller">Scroll</div>
    <output data-sh="scroll-info">{{ scrollSummary() }}</output>

    <div data-sh="fs-box">FS</div>
    <button type="button" data-sh="fs-toggle" (click)="fullscreen.toggle()">FS Toggle</button>
    <output data-sh="fs-state">{{ fullscreen.state().isFullscreen }}</output>

    <output data-sh="visibility">{{ visibility().state }}</output>
    <output data-sh="idle">{{ idle.state().idle }}</output>

    <button type="button" data-sh="countdown-start" (click)="countdown.start()">Start</button>
    <output data-sh="countdown-ms">{{ countdown.state().remainingMs }}</output>

    <button type="button" data-sh="tab-set" (click)="crossTab.set('beta')">Set</button>
    <output data-sh="tab-value">{{ crossTab.state().value }}</output>

    <button type="button" data-sh="share-btn" (click)="share.share({ title: 'Course', url: 'https://umstack.dev' })">Share</button>
    <output data-sh="share-status">{{ share.state().status }}</output>

    <div data-sh="print-area">Invoice</div>
    <button type="button" data-sh="print-btn" (click)="print.print()">Print</button>

    <button type="button" data-sh="throttle-btn" (click)="throttled.call()">Throttle</button>
    <output data-sh="throttle-count">{{ throttleCount() }}</output>

    <button type="button" data-sh="blob-set" (click)="setBlob()">Set Blob</button>
    <button type="button" data-sh="blob-clear" (click)="clearBlob()">Clear Blob</button>
    <output data-sh="blob-url">{{ objectUrl() ?? 'none' }}</output>

    <output data-sh="speech-status">{{ speech.state().status }}</output>
    <button type="button" data-sh="speech-speak" (click)="speech.speak('Привіт')">Speak</button>

    <output data-sh="dictation-status">{{ dictationSummary() }}</output>
    <button type="button" data-sh="dictation-start" (click)="dictation.start()">Start Dictation</button>
    <button type="button" data-sh="dictation-allow" (click)="dictation.acknowledgeDisclosure()">Allow</button>
  `,
})(StateHooksExample)

stateHooksContract('Angular', async (host, env) => {
  currentEnv = env
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(StateHooksExample, { environmentInjector: app.injector, hostElement: host })
  app.attachView(ref.hostView)
  return {
    async flush() {
      app.tick()
      await Promise.resolve()
      app.tick()
    },
    destroy() {
      ref.destroy()
      app.destroy()
    },
  }
})

it('is safe to invoke all 20 Angular state hooks during SSR when browser globals are unavailable', async () => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const injector = createEnvironmentInjector([], app.injector)
  vi.stubGlobal('document', undefined)
  vi.stubGlobal('window', undefined)
  try {
    runInInjectionContext(injector, () => {
      expect(injectUnsavedChanges().state().dirty).toBe(false)
      expect(injectFormDraft({ key: 'ssr' }).state().hasDraft).toBe(false)
      expect(injectAsyncAction(async () => 1).state().status).toBe('idle')
      expect(injectDelayedLoading(() => false)()).toBe(false)
      expect(injectUndoRedo('a').state().value).toBe('a')
      expect(injectTableUrlState().state().page).toBe(1)
      expect(injectNetworkStatus()().quality).toBe('unknown')
      expect(injectInViewport(() => null)().inView).toBe(false)
      expect(injectScrollPosition()().y).toBe(0)
      expect(injectFullscreen().state().supported).toBe(false)
      expect(injectPageVisibility()().visible).toBe(true)
      expect(injectIdle().state().idle).toBe(false)
      expect(injectCountdown({ durationMs: 5000 }).state().remainingMs).toBe(5000)
      expect(injectCrossTabState('ssr', { defaultValue: 'x' }).state().value).toBe('x')
      expect(injectShare().state().nativeSupported).toBe(false)
      expect(injectPrintSection().state().supported).toBe(false)
      expect(injectThrottledCallback(() => {}).pending()).toBe(false)
      expect(injectObjectUrl(() => null)()).toBeNull()
      expect(injectSpeechSynthesis().state().available).toBe(false)
      expect(injectDictation().state().supported).toBe(false)
    })
  } finally {
    vi.unstubAllGlobals()
    injector.destroy()
    app.destroy()
  }
})
