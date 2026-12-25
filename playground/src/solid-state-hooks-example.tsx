/** @jsxImportSource @solidjs/web */
import { createSignal, For, Show } from 'solid-js'
import { render } from '@solidjs/web'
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
} from '@umstack/solid/hooks'
import {
  dictationText,
  fullscreenText,
  lessonPage,
  lessonTable,
  type LessonDraft,
  saveLesson,
  scrollText,
  sortMark,
  speechText,
  stateHooksTexts,
} from './state-hooks-example-data'

function StateHooksExample() {
  const t = stateHooksTexts()

  const [title, setTitle] = createSignal('')
  const [refuse, setRefuse] = createSignal(false)
  const [left, setLeft] = createSignal(false)
  const unsaved = useUnsavedChanges({ message: t.leaveQuestion })
  const draft = useFormDraft<LessonDraft>({ key: 'umstack:solid:lesson', debounceMs: 300 })
  const save = useAsyncAction(
    (fail: boolean): Promise<void> => saveLesson(fail, save.signal()),
    { onSuccess: () => { unsaved.markClean(); draft.clear() } },
  )
  const showSaving = useDelayedLoading(() => save.state().busy)

  const notes = useUndoRedo('')
  const table = useTableUrlState(lessonTable)
  const lessons = () => lessonPage(table.state())

  const network = useNetworkStatus()
  const tab = usePageVisibility()
  const idle = useIdle({ timeoutMs: 5000 })
  const countdown = useCountdown({ durationMs: 10_000 })
  const clicks = useCrossTabState('umstack:solid:clicks', { defaultValue: 0 })

  const [scrollBox, setScrollBox] = createSignal<HTMLElement>()
  const scroll = useScrollPosition(scrollBox)
  const [finishLine, setFinishLine] = createSignal<HTMLElement>()
  const finish = useInViewport(finishLine)
  const [updates, setUpdates] = createSignal(0)
  const countUpdate = useThrottledCallback(() => { setUpdates(count => count + 1) }, { intervalMs: 200 })

  const [card, setCard] = createSignal<HTMLElement>()
  const fullscreen = useFullscreen(card)
  const share = useShare()
  const [receipt, setReceipt] = createSignal<HTMLElement>()
  const print = usePrintSection(receipt)
  const [picture, setPicture] = createSignal<File | null>(null)
  const pictureUrl = useObjectUrl(picture)

  const speech = useSpeechSynthesis({ lang: t.lang })
  const dictation = useDictation({ lang: t.lang })

  return (
    <div class="state-demo">
      <form
        aria-label={t.form}
        onInput={event => { unsaved.markDirty(); setLeft(false); draft.saveForm(event.currentTarget) }}
        onSubmit={event => { event.preventDefault(); void save.run(refuse()) }}
      >
        <h4>{t.form}</h4>
        <Show when={draft.state().hasDraft}>
          <div class="state-demo__card state-demo__row">
            <span>{t.offer(draft.state().draft?.title ?? '')}</span>
            <button type="button" onClick={() => { setTitle(draft.restore()?.title ?? ''); unsaved.markDirty() }}>{t.restore}</button>
            <button type="button" onClick={() => draft.discard()}>{t.discard}</button>
          </div>
        </Show>
        <label>{t.title}<input name="title" value={title()} onInput={event => setTitle(event.currentTarget.value)} /></label>
        <label>{t.code}<input name="code" type="password" autocomplete="off" /></label>
        <div class="state-demo__row">
          <button type="submit" disabled={save.state().busy}>{showSaving() ? t.saving : t.save}</button>
          <button type="button" disabled={!save.state().busy} onClick={() => save.cancel()}>{t.cancel}</button>
          <button type="button" onClick={() => { void unsaved.guardNavigation(() => { setLeft(true) }) }}>{t.leave}</button>
        </div>
        <p role="status">{left() ? t.left : save.state().status === 'error' ? t.refused : unsaved.state().dirty ? t.dirty : t.clean}</p>
      </form>
      <label class="state-demo__row">
        <input type="checkbox" checked={refuse()} onChange={event => setRefuse(event.currentTarget.checked)} />{t.refuse}
      </label>

      <section>
        <label>{t.notes}<textarea rows={2} value={notes.state().value} onInput={event => notes.set(event.currentTarget.value)} /></label>
        <div class="state-demo__row">
          <button type="button" disabled={!notes.state().canUndo} onClick={() => notes.undo()}>{t.undo(notes.state().pastCount)}</button>
          <button type="button" disabled={!notes.state().canRedo} onClick={() => notes.redo()}>{t.redo(notes.state().futureCount)}</button>
        </div>
      </section>

      <section>
        <h4>{t.table}</h4>
        <label>
          {t.kind}
          <select value={table.state().filters.kind ?? ''} onChange={event => table.setFilter('kind', event.currentTarget.value)}>
            <option value="">{t.all}</option>
            <option value="lecture">{t.lecture}</option>
            <option value="lab">{t.lab}</option>
          </select>
        </label>
        <table>
          <thead>
            <tr>
              <th><button type="button" onClick={() => table.toggleSort('name')}>{t.name}{sortMark(table.state(), 'name')}</button></th>
              <th><button type="button" onClick={() => table.toggleSort('minutes')}>{t.minutes}{sortMark(table.state(), 'minutes')}</button></th>
            </tr>
          </thead>
          <tbody><For each={lessons().rows}>{row => <tr><td>{row.name}</td><td>{row.minutes}</td></tr>}</For></tbody>
        </table>
        <div class="state-demo__row">
          <button type="button" disabled={lessons().page <= 1} onClick={() => table.setPage(lessons().page - 1)}>{t.previous}</button>
          <span>{t.page(lessons().page, lessons().pages)}</span>
          <button type="button" disabled={lessons().page >= lessons().pages} onClick={() => table.setPage(lessons().page + 1)}>{t.next}</button>
        </div>
      </section>

      <section>
        <h4>{t.around}</h4>
        <p>{t.network[network().quality]} {t.tab[tab().state]} {idle.state().idle ? t.idle : t.active}</p>
        <div class="state-demo__row">
          <button type="button" onClick={() => countdown.start()}>{t.start}</button>
          <button type="button" disabled={!countdown.state().running} onClick={() => countdown.pause()}>{t.pause}</button>
          <button type="button" disabled={countdown.state().running || countdown.state().completed} onClick={() => countdown.resume()}>{t.resume}</button>
          <span>{t.seconds(countdown.state().remainingMs)}</span>
        </div>
        <div><button type="button" onClick={() => clicks.set(count => count + 1)}>{t.tabs(clicks.state().value)}</button></div>
      </section>

      <section>
        <h4>{t.scroll}</h4>
        <div ref={setScrollBox} class="state-demo__card state-demo__scroll" tabindex={0} role="group" aria-label={t.scroll} onScroll={() => countUpdate.call()}>
          <p>{t.scrollStart}</p>
          <p ref={setFinishLine} class="state-demo__finish">{t.finish}</p>
        </div>
        <p>{finish().inView ? t.seen : t.notSeen} {scrollText(t, scroll(), updates())}</p>
      </section>

      <section>
        <h4>{t.device}</h4>
        <div ref={setCard} class="state-demo__card">
          <p ref={setReceipt}>{t.receipt}</p>
          <div class="state-demo__row">
            <Show when={fullscreen.state().supported} fallback={<span>{t.fullscreenMissing}</span>}>
              <button type="button" onClick={() => { void fullscreen.toggle() }}>{fullscreenText(t, fullscreen.state())}</button>
            </Show>
            <button type="button" onClick={() => { print.print() }}>{t.print}</button>
          </div>
        </div>
        <div class="state-demo__row">
          <button type="button" onClick={() => { void share.share({ title: t.receipt, url: window.location.href }) }}>{t.share}</button>
          <span role="status">{t.shareStatus[share.state().status]}</span>
        </div>
        <label>{t.picture}<input type="file" accept="image/*" onChange={event => setPicture(event.currentTarget.files?.[0] ?? null)} /></label>
        <Show when={pictureUrl()}>{url => <img src={url()} alt={t.pictureAlt} />}</Show>
      </section>

      <section>
        <h4>{t.sound}</h4>
        <div class="state-demo__row">
          <button type="button" disabled={!speech.state().selectedVoice} onClick={() => speech.speak(t.sample)}>{t.speak}</button>
          <button type="button" disabled={speech.state().status !== 'speaking'} onClick={() => speech.cancel()}>{t.stop}</button>
          <span>{speechText(t, speech.state())}</span>
        </div>
        <Show when={dictation.state().supported}><p>{dictation.state().onDevice ? t.soundStays : t.soundLeaves}</p></Show>
        <Show when={dictation.state().requiresDisclosure}>
          <label class="state-demo__row">
            <input
              type="checkbox"
              checked={dictation.state().disclosureAcknowledged}
              onChange={event => event.currentTarget.checked ? dictation.acknowledgeDisclosure() : dictation.revokeDisclosure()}
            />
            {t.agree}
          </label>
        </Show>
        <div class="state-demo__row">
          <button type="button" disabled={!dictation.state().supported || dictation.state().listening} onClick={() => dictation.start()}>{t.dictate}</button>
          <button type="button" disabled={!dictation.state().listening} onClick={() => dictation.stop()}>{t.stop}</button>
          <span role="status">{dictationText(t, dictation.state())}</span>
        </div>
        <p>{dictation.state().transcript} {dictation.state().interimTranscript}</p>
      </section>
    </div>
  )
}

export function mountSolidStateHooks(container: HTMLElement): () => void {
  return render(() => <StateHooksExample />, container)
}
