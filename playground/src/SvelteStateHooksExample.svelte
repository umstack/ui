<script lang="ts">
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
  } from '@umstack/svelte/hooks'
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

  const t = stateHooksTexts()

  let title = $state('')
  let refuse = $state(false)
  let left = $state(false)
  const unsaved = useUnsavedChanges({ message: t.leaveQuestion })
  const draft = useFormDraft<LessonDraft>({ key: 'umstack:svelte:lesson', debounceMs: 300 })
  const save = useAsyncAction(
    (fail: boolean): Promise<void> => saveLesson(fail, save.signal()),
    { onSuccess: () => { unsaved.markClean(); draft.clear() } },
  )
  const showSaving = useDelayedLoading(() => $save.busy)

  const notes = useUndoRedo('')
  const table = useTableUrlState(lessonTable)
  const lessons = $derived(lessonPage($table))

  const network = useNetworkStatus()
  const tab = usePageVisibility()
  const idle = useIdle({ timeoutMs: 5000 })
  const countdown = useCountdown({ durationMs: 10_000 })
  const clicks = useCrossTabState('umstack:svelte:clicks', { defaultValue: 0 })

  const scroll = useScrollPosition()
  const finish = useInViewport()
  let updates = $state(0)
  const countUpdate = useThrottledCallback(() => { updates += 1 }, { intervalMs: 200 })

  const fullscreen = useFullscreen()
  const share = useShare()
  const print = usePrintSection()
  let picture = $state.raw<File | null>(null)
  const pictureUrl = useObjectUrl(() => picture)

  const speech = useSpeechSynthesis({ lang: t.lang })
  const dictation = useDictation({ lang: t.lang })
</script>

<div class="state-demo">
  <form
    aria-label={t.form}
    oninput={event => { unsaved.markDirty(); left = false; draft.saveForm(event.currentTarget) }}
    onsubmit={event => { event.preventDefault(); void save.run(refuse) }}
  >
    <h4>{t.form}</h4>
    {#if $draft.hasDraft}
      <div class="state-demo__card state-demo__row">
        <span>{t.offer($draft.draft?.title ?? '')}</span>
        <button type="button" onclick={() => { title = draft.restore()?.title ?? ''; unsaved.markDirty() }}>{t.restore}</button>
        <button type="button" onclick={() => draft.discard()}>{t.discard}</button>
      </div>
    {/if}
    <label>{t.title}<input name="title" bind:value={title} /></label>
    <label>{t.code}<input name="code" type="password" autocomplete="off" /></label>
    <div class="state-demo__row">
      <button type="submit" disabled={$save.busy}>{$showSaving ? t.saving : t.save}</button>
      <button type="button" disabled={!$save.busy} onclick={() => save.cancel()}>{t.cancel}</button>
      <button type="button" onclick={() => { void unsaved.guardNavigation(() => { left = true }) }}>{t.leave}</button>
    </div>
    <p role="status">{left ? t.left : $save.status === 'error' ? t.refused : $unsaved.dirty ? t.dirty : t.clean}</p>
  </form>
  <label class="state-demo__row"><input type="checkbox" bind:checked={refuse} />{t.refuse}</label>

  <section>
    <label>{t.notes}<textarea rows={2} value={$notes.value} oninput={event => notes.set(event.currentTarget.value)}></textarea></label>
    <div class="state-demo__row">
      <button type="button" disabled={!$notes.canUndo} onclick={() => notes.undo()}>{t.undo($notes.pastCount)}</button>
      <button type="button" disabled={!$notes.canRedo} onclick={() => notes.redo()}>{t.redo($notes.futureCount)}</button>
    </div>
  </section>

  <section>
    <h4>{t.table}</h4>
    <label>
      {t.kind}
      <select value={$table.filters.kind ?? ''} onchange={event => table.setFilter('kind', event.currentTarget.value)}>
        <option value="">{t.all}</option>
        <option value="lecture">{t.lecture}</option>
        <option value="lab">{t.lab}</option>
      </select>
    </label>
    <table>
      <thead>
        <tr>
          <th><button type="button" onclick={() => table.toggleSort('name')}>{t.name}{sortMark($table, 'name')}</button></th>
          <th><button type="button" onclick={() => table.toggleSort('minutes')}>{t.minutes}{sortMark($table, 'minutes')}</button></th>
        </tr>
      </thead>
      <tbody>
        {#each lessons.rows as row (row.name)}
          <tr><td>{row.name}</td><td>{row.minutes}</td></tr>
        {/each}
      </tbody>
    </table>
    <div class="state-demo__row">
      <button type="button" disabled={lessons.page <= 1} onclick={() => table.setPage(lessons.page - 1)}>{t.previous}</button>
      <span>{t.page(lessons.page, lessons.pages)}</span>
      <button type="button" disabled={lessons.page >= lessons.pages} onclick={() => table.setPage(lessons.page + 1)}>{t.next}</button>
    </div>
  </section>

  <section>
    <h4>{t.around}</h4>
    <p>{t.network[$network.quality]} {t.tab[$tab.state]} {$idle.idle ? t.idle : t.active}</p>
    <div class="state-demo__row">
      <button type="button" onclick={() => countdown.start()}>{t.start}</button>
      <button type="button" disabled={!$countdown.running} onclick={() => countdown.pause()}>{t.pause}</button>
      <button type="button" disabled={$countdown.running || $countdown.completed} onclick={() => countdown.resume()}>{t.resume}</button>
      <span>{t.seconds($countdown.remainingMs)}</span>
    </div>
    <div><button type="button" onclick={() => clicks.set(count => count + 1)}>{t.tabs($clicks.value)}</button></div>
  </section>

  <section>
    <h4>{t.scroll}</h4>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (a scroll box must be reachable with the keyboard) -->
    <div {@attach scroll.attach} class="state-demo__card state-demo__scroll" tabindex="0" role="group" aria-label={t.scroll} onscroll={() => countUpdate.call()}>
      <p>{t.scrollStart}</p>
      <p {@attach finish.attach} class="state-demo__finish">{t.finish}</p>
    </div>
    <p>{$finish.inView ? t.seen : t.notSeen} {scrollText(t, $scroll, updates)}</p>
  </section>

  <section>
    <h4>{t.device}</h4>
    <div {@attach fullscreen.attach} class="state-demo__card">
      <p {@attach print.attach}>{t.receipt}</p>
      <div class="state-demo__row">
        {#if $fullscreen.supported}
          <button type="button" onclick={() => { void fullscreen.toggle() }}>{fullscreenText(t, $fullscreen)}</button>
        {:else}
          <span>{t.fullscreenMissing}</span>
        {/if}
        <button type="button" onclick={() => { print.print() }}>{t.print}</button>
      </div>
    </div>
    <div class="state-demo__row">
      <button type="button" onclick={() => { void share.share({ title: t.receipt, url: window.location.href }) }}>{t.share}</button>
      <span role="status">{t.shareStatus[$share.status]}</span>
    </div>
    <label>{t.picture}<input type="file" accept="image/*" onchange={event => { picture = event.currentTarget.files?.[0] ?? null }} /></label>
    {#if $pictureUrl}<img src={$pictureUrl} alt={t.pictureAlt} />{/if}
  </section>

  <section>
    <h4>{t.sound}</h4>
    <div class="state-demo__row">
      <button type="button" disabled={!$speech.selectedVoice} onclick={() => { speech.speak(t.sample) }}>{t.speak}</button>
      <button type="button" disabled={$speech.status !== 'speaking'} onclick={() => speech.cancel()}>{t.stop}</button>
      <span>{speechText(t, $speech)}</span>
    </div>
    {#if $dictation.supported}<p>{$dictation.onDevice ? t.soundStays : t.soundLeaves}</p>{/if}
    {#if $dictation.requiresDisclosure}
      <label class="state-demo__row">
        <input
          type="checkbox"
          checked={$dictation.disclosureAcknowledged}
          onchange={event => event.currentTarget.checked ? dictation.acknowledgeDisclosure() : dictation.revokeDisclosure()}
        />
        {t.agree}
      </label>
    {/if}
    <div class="state-demo__row">
      <button type="button" disabled={!$dictation.supported || $dictation.listening} onclick={() => { dictation.start() }}>{t.dictate}</button>
      <button type="button" disabled={!$dictation.listening} onclick={() => dictation.stop()}>{t.stop}</button>
      <span role="status">{dictationText(t, $dictation)}</span>
    </div>
    <p>{$dictation.transcript} {$dictation.interimTranscript}</p>
  </section>
</div>
