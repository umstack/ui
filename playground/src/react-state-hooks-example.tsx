/** @jsxImportSource react */
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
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
} from '@umstack/react/hooks'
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
  const [t] = useState(stateHooksTexts)

  const [title, setTitle] = useState('')
  const [refuse, setRefuse] = useState(false)
  const [left, setLeft] = useState(false)
  const unsaved = useUnsavedChanges({ message: t.leaveQuestion })
  const draft = useFormDraft<LessonDraft>({ key: 'umstack:react:lesson', debounceMs: 300 })
  const save = useAsyncAction(
    (fail: boolean): Promise<void> => saveLesson(fail, save.signal()),
    { onSuccess: () => { unsaved.markClean(); draft.clear() } },
  )
  const showSaving = useDelayedLoading(save.busy)

  const notes = useUndoRedo('')
  const table = useTableUrlState(lessonTable)
  const { rows, page, pages } = lessonPage(table)

  const network = useNetworkStatus()
  const tab = usePageVisibility()
  const idle = useIdle({ timeoutMs: 5000 })
  const countdown = useCountdown({ durationMs: 10_000 })
  const clicks = useCrossTabState('umstack:react:clicks', { defaultValue: 0 })

  const scroll = useScrollPosition<HTMLDivElement>()
  const finish = useInViewport<HTMLParagraphElement>()
  const [updates, setUpdates] = useState(0)
  const countUpdate = useThrottledCallback(() => setUpdates(count => count + 1), { intervalMs: 200 })

  const fullscreen = useFullscreen<HTMLDivElement>()
  const share = useShare()
  const print = usePrintSection<HTMLParagraphElement>()
  const [picture, setPicture] = useState<File | null>(null)
  const pictureUrl = useObjectUrl(picture)

  const speech = useSpeechSynthesis({ lang: t.lang })
  const dictation = useDictation({ lang: t.lang })

  return (
    <div className="state-demo">
      <form
        aria-label={t.form}
        onInput={event => { unsaved.markDirty(); setLeft(false); draft.saveForm(event.currentTarget) }}
        onSubmit={event => { event.preventDefault(); void save.run(refuse) }}
      >
        <h4>{t.form}</h4>
        {draft.hasDraft && (
          <div className="state-demo__card state-demo__row">
            <span>{t.offer(draft.draft?.title ?? '')}</span>
            <button type="button" onClick={() => { setTitle(draft.restore()?.title ?? ''); unsaved.markDirty() }}>{t.restore}</button>
            <button type="button" onClick={draft.discard}>{t.discard}</button>
          </div>
        )}
        <label>{t.title}<input name="title" value={title} onChange={event => setTitle(event.currentTarget.value)} /></label>
        <label>{t.code}<input name="code" type="password" autoComplete="off" /></label>
        <div className="state-demo__row">
          <button type="submit" disabled={save.busy}>{showSaving ? t.saving : t.save}</button>
          <button type="button" disabled={!save.busy} onClick={save.cancel}>{t.cancel}</button>
          <button type="button" onClick={() => { void unsaved.guardNavigation(() => setLeft(true)) }}>{t.leave}</button>
        </div>
        <p role="status">{left ? t.left : save.status === 'error' ? t.refused : unsaved.dirty ? t.dirty : t.clean}</p>
      </form>
      <label className="state-demo__row">
        <input type="checkbox" checked={refuse} onChange={event => setRefuse(event.currentTarget.checked)} />{t.refuse}
      </label>

      <section>
        <label>{t.notes}<textarea rows={2} value={notes.value} onChange={event => notes.set(event.currentTarget.value)} /></label>
        <div className="state-demo__row">
          <button type="button" disabled={!notes.canUndo} onClick={notes.undo}>{t.undo(notes.pastCount)}</button>
          <button type="button" disabled={!notes.canRedo} onClick={notes.redo}>{t.redo(notes.futureCount)}</button>
        </div>
      </section>

      <section>
        <h4>{t.table}</h4>
        <label>
          {t.kind}
          <select value={table.filters.kind ?? ''} onChange={event => table.setFilter('kind', event.currentTarget.value)}>
            <option value="">{t.all}</option>
            <option value="lecture">{t.lecture}</option>
            <option value="lab">{t.lab}</option>
          </select>
        </label>
        <table>
          <thead>
            <tr>
              <th><button type="button" onClick={() => table.toggleSort('name')}>{t.name}{sortMark(table, 'name')}</button></th>
              <th><button type="button" onClick={() => table.toggleSort('minutes')}>{t.minutes}{sortMark(table, 'minutes')}</button></th>
            </tr>
          </thead>
          <tbody>{rows.map(row => <tr key={row.name}><td>{row.name}</td><td>{row.minutes}</td></tr>)}</tbody>
        </table>
        <div className="state-demo__row">
          <button type="button" disabled={page <= 1} onClick={() => table.setPage(page - 1)}>{t.previous}</button>
          <span>{t.page(page, pages)}</span>
          <button type="button" disabled={page >= pages} onClick={() => table.setPage(page + 1)}>{t.next}</button>
        </div>
      </section>

      <section>
        <h4>{t.around}</h4>
        <p>{t.network[network.quality]} {t.tab[tab.state]} {idle.idle ? t.idle : t.active}</p>
        <div className="state-demo__row">
          <button type="button" onClick={() => countdown.start()}>{t.start}</button>
          <button type="button" disabled={!countdown.running} onClick={countdown.pause}>{t.pause}</button>
          <button type="button" disabled={countdown.running || countdown.completed} onClick={countdown.resume}>{t.resume}</button>
          <span>{t.seconds(countdown.remainingMs)}</span>
        </div>
        <div><button type="button" onClick={() => clicks.set(count => count + 1)}>{t.tabs(clicks.value)}</button></div>
      </section>

      <section>
        <h4>{t.scroll}</h4>
        <div ref={scroll.ref} className="state-demo__card state-demo__scroll" tabIndex={0} role="group" aria-label={t.scroll} onScroll={countUpdate.call}>
          <p>{t.scrollStart}</p>
          <p ref={finish.ref} className="state-demo__finish">{t.finish}</p>
        </div>
        <p>{finish.inView ? t.seen : t.notSeen} {scrollText(t, scroll, updates)}</p>
      </section>

      <section>
        <h4>{t.device}</h4>
        <div ref={fullscreen.ref} className="state-demo__card">
          <p ref={print.ref}>{t.receipt}</p>
          <div className="state-demo__row">
            {fullscreen.supported
              ? <button type="button" onClick={() => { void fullscreen.toggle() }}>{fullscreenText(t, fullscreen)}</button>
              : <span>{t.fullscreenMissing}</span>}
            <button type="button" onClick={() => print.print()}>{t.print}</button>
          </div>
        </div>
        <div className="state-demo__row">
          <button type="button" onClick={() => { void share.share({ title: t.receipt, url: window.location.href }) }}>{t.share}</button>
          <span role="status">{t.shareStatus[share.status]}</span>
        </div>
        <label>{t.picture}<input type="file" accept="image/*" onChange={event => setPicture(event.currentTarget.files?.[0] ?? null)} /></label>
        {pictureUrl && <img src={pictureUrl} alt={t.pictureAlt} />}
      </section>

      <section>
        <h4>{t.sound}</h4>
        <div className="state-demo__row">
          <button type="button" disabled={!speech.selectedVoice} onClick={() => speech.speak(t.sample)}>{t.speak}</button>
          <button type="button" disabled={speech.status !== 'speaking'} onClick={speech.cancel}>{t.stop}</button>
          <span>{speechText(t, speech)}</span>
        </div>
        {dictation.supported && <p>{dictation.onDevice ? t.soundStays : t.soundLeaves}</p>}
        {dictation.requiresDisclosure && (
          <label className="state-demo__row">
            <input
              type="checkbox"
              checked={dictation.disclosureAcknowledged}
              onChange={event => event.currentTarget.checked ? dictation.acknowledgeDisclosure() : dictation.revokeDisclosure()}
            />
            {t.agree}
          </label>
        )}
        <div className="state-demo__row">
          <button type="button" disabled={!dictation.supported || dictation.listening} onClick={() => dictation.start()}>{t.dictate}</button>
          <button type="button" disabled={!dictation.listening} onClick={dictation.stop}>{t.stop}</button>
          <span role="status">{dictationText(t, dictation)}</span>
        </div>
        <p>{dictation.transcript} {dictation.interimTranscript}</p>
      </section>
    </div>
  )
}

export function mountReactStateHooks(container: HTMLElement): () => void {
  const root = createRoot(container)
  root.render(<StateHooksExample />)
  return () => root.unmount()
}
