import { createRoot, on, type Handle } from '@remix-run/component'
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
} from '@umstack/remix/hooks'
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

function StateHooksExample(handle: Handle) {
  const t = stateHooksTexts()

  let title = ''
  let refuse = false
  let left = false
  const unsaved = useUnsavedChanges(handle, { message: t.leaveQuestion })
  const draft = useFormDraft<LessonDraft>(handle, { key: 'umstack:remix:lesson', debounceMs: 300 })
  const save = useAsyncAction(
    handle,
    (fail: boolean): Promise<void> => saveLesson(fail, save.signal()),
    { onSuccess: () => { unsaved.markClean(); draft.clear() } },
  )
  const showSaving = useDelayedLoading(handle, () => save.state().busy)

  const notes = useUndoRedo(handle, '')
  const table = useTableUrlState(handle, lessonTable)

  const network = useNetworkStatus(handle)
  const tab = usePageVisibility(handle)
  const idle = useIdle(handle, { timeoutMs: 5000 })
  const countdown = useCountdown(handle, { durationMs: 10_000 })
  const clicks = useCrossTabState(handle, 'umstack:remix:clicks', { defaultValue: 0 })

  const scroll = useScrollPosition(handle)
  const finish = useInViewport(handle)
  let updates = 0
  const countUpdate = useThrottledCallback(handle, () => { updates += 1; void handle.update() }, { intervalMs: 200 })

  const fullscreen = useFullscreen(handle)
  const share = useShare(handle)
  const print = usePrintSection(handle)
  let picture: File | null = null
  const pictureUrl = useObjectUrl(handle, () => picture)

  const speech = useSpeechSynthesis(handle, { lang: t.lang })
  const dictation = useDictation(handle, { lang: t.lang })

  const update = (change: () => void) => { change(); void handle.update() }

  return () => {
    const { rows, page, pages } = lessonPage(table.state())
    const offered = draft.state()
    const url = pictureUrl()
    const heard = dictation.state()
    return (
      <div class="state-demo">
        <form
          aria-label={t.form}
          mix={[
            on<HTMLFormElement>('input', (event) => {
              unsaved.markDirty()
              draft.saveForm(event.currentTarget)
              update(() => { left = false })
            }),
            on<HTMLFormElement>('submit', (event) => { event.preventDefault(); void save.run(refuse) }),
          ]}
        >
          <h4>{t.form}</h4>
          {offered.hasDraft ? (
            <div class="state-demo__card state-demo__row">
              <span>{t.offer(offered.draft?.title ?? '')}</span>
              <button type="button" mix={on('click', () => { unsaved.markDirty(); update(() => { title = draft.restore()?.title ?? '' }) })}>{t.restore}</button>
              <button type="button" mix={on('click', () => draft.discard())}>{t.discard}</button>
            </div>
          ) : null}
          <label>{t.title}<input name="title" value={title} mix={on<HTMLInputElement>('input', (event) => { title = event.currentTarget.value })} /></label>
          <label>{t.code}<input name="code" type="password" autocomplete="off" /></label>
          <div class="state-demo__row">
            <button type="submit" disabled={save.state().busy}>{showSaving() ? t.saving : t.save}</button>
            <button type="button" disabled={!save.state().busy} mix={on('click', () => save.cancel())}>{t.cancel}</button>
            <button type="button" mix={on('click', () => { void unsaved.guardNavigation(() => update(() => { left = true })) })}>{t.leave}</button>
          </div>
          <p role="status">{left ? t.left : save.state().status === 'error' ? t.refused : unsaved.state().dirty ? t.dirty : t.clean}</p>
        </form>
        <label class="state-demo__row">
          <input type="checkbox" checked={refuse} mix={on<HTMLInputElement>('change', (event) => { const next = event.currentTarget.checked; update(() => { refuse = next }) })} />{t.refuse}
        </label>

        <section>
          <label>{t.notes}<textarea rows={2} value={notes.state().value} mix={on<HTMLTextAreaElement>('input', event => notes.set(event.currentTarget.value))} /></label>
          <div class="state-demo__row">
            <button type="button" disabled={!notes.state().canUndo} mix={on('click', () => { notes.undo() })}>{t.undo(notes.state().pastCount)}</button>
            <button type="button" disabled={!notes.state().canRedo} mix={on('click', () => { notes.redo() })}>{t.redo(notes.state().futureCount)}</button>
          </div>
        </section>

        <section>
          <h4>{t.table}</h4>
          <label>
            {t.kind}
            <select value={table.state().filters.kind ?? ''} mix={on<HTMLSelectElement>('change', event => table.setFilter('kind', event.currentTarget.value))}>
              <option value="">{t.all}</option>
              <option value="lecture">{t.lecture}</option>
              <option value="lab">{t.lab}</option>
            </select>
          </label>
          <table>
            <thead>
              <tr>
                <th><button type="button" mix={on('click', () => table.toggleSort('name'))}>{t.name}{sortMark(table.state(), 'name')}</button></th>
                <th><button type="button" mix={on('click', () => table.toggleSort('minutes'))}>{t.minutes}{sortMark(table.state(), 'minutes')}</button></th>
              </tr>
            </thead>
            <tbody>{rows.map(row => <tr key={row.name}><td>{row.name}</td><td>{row.minutes}</td></tr>)}</tbody>
          </table>
          <div class="state-demo__row">
            <button type="button" disabled={page <= 1} mix={on('click', () => table.setPage(page - 1))}>{t.previous}</button>
            <span>{t.page(page, pages)}</span>
            <button type="button" disabled={page >= pages} mix={on('click', () => table.setPage(page + 1))}>{t.next}</button>
          </div>
        </section>

        <section>
          <h4>{t.around}</h4>
          <p>{t.network[network().quality]} {t.tab[tab().state]} {idle.state().idle ? t.idle : t.active}</p>
          <div class="state-demo__row">
            <button type="button" mix={on('click', () => countdown.start())}>{t.start}</button>
            <button type="button" disabled={!countdown.state().running} mix={on('click', () => countdown.pause())}>{t.pause}</button>
            <button type="button" disabled={countdown.state().running || countdown.state().completed} mix={on('click', () => countdown.resume())}>{t.resume}</button>
            <span>{t.seconds(countdown.state().remainingMs)}</span>
          </div>
          <div><button type="button" mix={on('click', () => clicks.set(count => count + 1))}>{t.tabs(clicks.state().value)}</button></div>
        </section>

        <section>
          <h4>{t.scroll}</h4>
          <div class="state-demo__card state-demo__scroll" tabindex={0} role="group" aria-label={t.scroll} mix={[scroll.mix, on('scroll', () => countUpdate.call())]}>
            <p>{t.scrollStart}</p>
            <p class="state-demo__finish" mix={finish.mix}>{t.finish}</p>
          </div>
          <p>{finish.state().inView ? t.seen : t.notSeen} {scrollText(t, scroll.state(), updates)}</p>
        </section>

        <section>
          <h4>{t.device}</h4>
          <div class="state-demo__card" mix={fullscreen.mix}>
            <p mix={print.mix}>{t.receipt}</p>
            <div class="state-demo__row">
              {fullscreen.state().supported
                ? <button type="button" mix={on('click', () => { void fullscreen.toggle() })}>{fullscreenText(t, fullscreen.state())}</button>
                : <span>{t.fullscreenMissing}</span>}
              <button type="button" mix={on('click', () => { print.print() })}>{t.print}</button>
            </div>
          </div>
          <div class="state-demo__row">
            <button type="button" mix={on('click', () => { void share.share({ title: t.receipt, url: window.location.href }) })}>{t.share}</button>
            <span role="status">{t.shareStatus[share.state().status]}</span>
          </div>
          <label>{t.picture}<input type="file" accept="image/*" mix={on<HTMLInputElement>('change', (event) => { const file = event.currentTarget.files?.[0] ?? null; update(() => { picture = file }) })} /></label>
          {url ? <img src={url} alt={t.pictureAlt} /> : null}
        </section>

        <section>
          <h4>{t.sound}</h4>
          <div class="state-demo__row">
            <button type="button" disabled={!speech.state().selectedVoice} mix={on('click', () => { speech.speak(t.sample) })}>{t.speak}</button>
            <button type="button" disabled={speech.state().status !== 'speaking'} mix={on('click', () => speech.cancel())}>{t.stop}</button>
            <span>{speechText(t, speech.state())}</span>
          </div>
          {heard.supported ? <p>{heard.onDevice ? t.soundStays : t.soundLeaves}</p> : null}
          {heard.requiresDisclosure ? (
            <label class="state-demo__row">
              <input
                type="checkbox"
                checked={heard.disclosureAcknowledged}
                mix={on<HTMLInputElement>('change', event => event.currentTarget.checked ? dictation.acknowledgeDisclosure() : dictation.revokeDisclosure())}
              />
              {t.agree}
            </label>
          ) : null}
          <div class="state-demo__row">
            <button type="button" disabled={!heard.supported || heard.listening} mix={on('click', () => { dictation.start() })}>{t.dictate}</button>
            <button type="button" disabled={!heard.listening} mix={on('click', () => dictation.stop())}>{t.stop}</button>
            <span role="status">{dictationText(t, heard)}</span>
          </div>
          <p>{heard.transcript} {heard.interimTranscript}</p>
        </section>
      </div>
    )
  }
}

export function mountRemixStateHooks(container: HTMLElement): () => void {
  const root = createRoot(container)
  root.render(<StateHooksExample />)
  return () => root.dispose()
}
