import {
  createAsyncAction,
  createCountdown,
  createCrossTabState,
  createDelayedLoading,
  createDictation,
  createFormDraft,
  createFullscreen,
  createIdle,
  createInViewport,
  createNetworkStatus,
  createObjectUrl,
  createPageVisibility,
  createPrintSection,
  createScrollPosition,
  createShare,
  createSpeechSynthesis,
  createTableUrlState,
  createThrottle,
  createUndoRedo,
  createUnsavedChanges,
} from '@umstack/core'
import { getLocale } from './i18n'
import { section, showcase } from './showcase'

const COPY = {
  en: {
    draftTitle: 'Form draft & unsaved-changes guard (619, 620)',
    courseLabel: 'Course title',
    notesLabel: 'Syllabus notes',
    passwordLabel: 'Instructor PIN (never saved)',
    fileLabel: 'Attachment (never saved)',
    saveDraft: 'Save draft',
    restoreDraft: 'Restore draft',
    discardDraft: 'Discard draft',
    tryLeave: 'Try in-app leave',
    markSaved: 'Mark saved',
    actionTitle: 'Single-flight action & delayed spinner (621, 622)',
    runFast: 'Run fast (100 ms — no blink)',
    runSlow: 'Run slow (700 ms — click twice)',
    runFail: 'Simulate failure',
    undoTitle: 'Undo & redo with grouping and limit (623)',
    undoPlaceholder: 'Type fast to group edits into one step…',
    undo: 'Undo',
    redo: 'Redo',
    commit: 'Commit step',
    tableTitle: 'Table state in URL address (624)',
    sortName: 'Toggle sort: name',
    sortCredits: 'Toggle sort: credits',
    filterActive: 'Filter: active',
    clearFilter: 'Clear filter',
    nextPage: 'Next page',
    badUrl: 'Test invalid URL params',
    envTitle: 'Connection, visibility, idle, wall-clock countdown & cross-tab sync (628, 639–642)',
    startTimer: 'Start 15 s countdown',
    pauseTimer: 'Pause',
    resetTimer: 'Reset',
    bumpTab: 'Broadcast +1 to tabs',
    scrollTitle: 'Viewport visibility, scroll direction & throttled callback (629, 630, 645)',
    deviceTitle: 'Fullscreen, system share, print section & object URL previews (638, 643, 644, 646)',
    toggleFs: 'Toggle fullscreen',
    shareBtn: 'Share course link',
    printBtn: 'Print receipt only',
    genPreview: 'Generate preview image',
    clearPreview: 'Revoke preview',
    speechTitle: 'Speech synthesis & privacy-gated dictation (647, 648)',
    speakBtn: 'Speak aloud',
    stopSpeak: 'Stop',
    allowAudio: 'I understand audio may be sent for recognition',
    startDictation: 'Start dictation',
    stopDictation: 'Stop dictation',
  },
  uk: {
    draftTitle: 'Чернетка форми та попередження про незбережені зміни (619, 620)',
    courseLabel: 'Назва курсу',
    notesLabel: 'Нотатки програми',
    passwordLabel: 'PIN викладача (ніколи не зберігається)',
    fileLabel: 'Файл (ніколи не зберігається)',
    saveDraft: 'Зберегти чернетку',
    restoreDraft: 'Відновити чернетку',
    discardDraft: 'Відхилити чернетку',
    tryLeave: 'Спробувати перейти',
    markSaved: 'Позначити збереженим',
    actionTitle: 'Одноразова дія та спінер із затримкою (621, 622)',
    runFast: 'Швидка дія (100 мс — без блимання)',
    runSlow: 'Повільна дія (700 мс — клікніть двічі)',
    runFail: 'Змоделювати помилку',
    undoTitle: 'Скасування та повторення з групуванням і лімітом (623)',
    undoPlaceholder: 'Друкуйте швидко, щоб об’єднати правки в один крок…',
    undo: 'Скасувати',
    redo: 'Повторити',
    commit: 'Зафіксувати крок',
    tableTitle: 'Стан таблиці в адресному рядку (624)',
    sortName: 'Сортування: назва',
    sortCredits: 'Сортування: кредити',
    filterActive: 'Фільтр: активні',
    clearFilter: 'Скинути фільтр',
    nextPage: 'Наступна сторінка',
    badUrl: 'Перевірити некоректні параметри URL',
    envTitle: 'З’єднання, видимість вкладки, бездіяльність, таймер і синхронізація вкладок (628, 639–642)',
    startTimer: 'Запустити 15 с таймер',
    pauseTimer: 'Пауза',
    resetTimer: 'Скинути',
    bumpTab: 'Надіслати +1 іншим вкладкам',
    scrollTitle: 'Видимість елемента, напрямок прокручування та тротлінг (629, 630, 645)',
    deviceTitle: 'Повний екран, системний шеринг, друк секції та очищення object URL (638, 643, 644, 646)',
    toggleFs: 'Повний екран',
    shareBtn: 'Поділитися посиланням',
    printBtn: 'Надрукувати лише квитанцію',
    genPreview: 'Створити прев’ю зображення',
    clearPreview: 'Очистити прев’ю',
    speechTitle: 'Озвучування тексту та диктування з повідомленням про приватність (647, 648)',
    speakBtn: 'Озвучити',
    stopSpeak: 'Зупинити',
    allowAudio: 'Розумію, що аудіо може надсилатися на сервіс розпізнавання',
    startDictation: 'Почати диктування',
    stopDictation: 'Зупинити диктування',
  },
} as const

/**
 * Interactive playground showcase for all 20 state & browser capability hooks
 * (items 619–624, 628–630, 638–648). Safe in dark theme and RTL.
 */
export function mountStateHooksPreview(container: HTMLElement): () => void {
  const t = getLocale() === 'uk' ? COPY.uk : COPY.en
  const cleanups: (() => void)[] = []

  container.innerHTML = showcase(
    section(t.draftTitle, `
      <form id="sh-draft-form" style="inline-size:100%;max-inline-size:32rem;display:grid;gap:0.625rem">
        <div id="sh-draft-banner" hidden style="padding:0.625rem 0.75rem;border-radius:8px;border:1px solid var(--um-primary,#006fee);background:var(--um-content1,#fff);display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap">
          <span id="sh-draft-offer" style="font-size:0.875rem"></span>
          <button type="button" id="sh-draft-restore">${t.restoreDraft}</button>
          <button type="button" id="sh-draft-discard">${t.discardDraft}</button>
        </div>
        <label style="display:grid;gap:0.25rem;font-size:0.875rem">
          <span>${t.courseLabel}</span>
          <input id="sh-draft-title" name="title" type="text" value="" placeholder="Linear Algebra" />
        </label>
        <label style="display:grid;gap:0.25rem;font-size:0.875rem">
          <span>${t.notesLabel}</span>
          <textarea id="sh-draft-notes" name="notes" rows="2" placeholder="Week 1 syllabus…"></textarea>
        </label>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(12rem,1fr));gap:0.5rem">
          <label style="display:grid;gap:0.25rem;font-size:0.875rem">
            <span>${t.passwordLabel}</span>
            <input id="sh-draft-pin" name="pin" type="password" value="9421" />
          </label>
          <label style="display:grid;gap:0.25rem;font-size:0.875rem">
            <span>${t.fileLabel}</span>
            <input id="sh-draft-file" name="attachment" type="file" />
          </label>
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
          <button type="button" id="sh-draft-save">${t.saveDraft}</button>
          <button type="button" id="sh-leave-btn">${t.tryLeave}</button>
          <button type="button" id="sh-clean-btn">${t.markSaved}</button>
        </div>
        <output id="sh-draft-status" aria-live="polite" style="font-size:0.875rem">Clean form · storage: ok</output>
      </form>
    `),
    section(t.actionTitle, `
      <div style="inline-size:100%;max-inline-size:32rem;display:grid;gap:0.625rem">
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
          <button type="button" id="sh-act-fast">${t.runFast}</button>
          <button type="button" id="sh-act-slow">${t.runSlow}</button>
          <button type="button" id="sh-act-fail">${t.runFail}</button>
        </div>
        <div style="display:flex;gap:0.75rem;align-items:center;flex-wrap:wrap;font-size:0.875rem">
          <span id="sh-act-spinner" hidden style="padding:0.25rem 0.5rem;border-radius:999px;background:var(--um-primary,#006fee);color:#fff">Loading…</span>
          <output id="sh-act-status" aria-live="polite">status: idle · runs: 0 · spinner: hidden</output>
        </div>
      </div>
    `),
    section(t.undoTitle, `
      <div style="inline-size:100%;max-inline-size:32rem;display:grid;gap:0.5rem">
        <input id="sh-undo-input" type="text" value="Draft syllabus" placeholder="${t.undoPlaceholder}" />
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center">
          <button type="button" id="sh-undo-btn">${t.undo}</button>
          <button type="button" id="sh-redo-btn">${t.redo}</button>
          <button type="button" id="sh-undo-commit">${t.commit}</button>
          <output id="sh-undo-status" style="font-size:0.875rem">past: 0 · future: 0 (limit: 20, group: 500 ms)</output>
        </div>
      </div>
    `),
    section(t.tableTitle, `
      <div style="inline-size:100%;max-inline-size:34rem;display:grid;gap:0.5rem">
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
          <button type="button" id="sh-tbl-name">${t.sortName}</button>
          <button type="button" id="sh-tbl-credits">${t.sortCredits}</button>
          <button type="button" id="sh-tbl-filter">${t.filterActive}</button>
          <button type="button" id="sh-tbl-clear">${t.clearFilter}</button>
          <button type="button" id="sh-tbl-page">${t.nextPage}</button>
          <button type="button" id="sh-tbl-bad">${t.badUrl}</button>
        </div>
        <output id="sh-tbl-status" style="font-size:0.875rem;font-family:monospace"></output>
      </div>
    `),
    section(t.envTitle, `
      <div style="inline-size:100%;max-inline-size:36rem;display:grid;gap:0.625rem">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(13rem,1fr));gap:0.5rem;font-size:0.875rem">
          <div style="padding:0.625rem;border:1px solid var(--um-divider,#d4d4d8);border-radius:8px">
            <strong>Network (628):</strong> <output id="sh-net-out">—</output>
          </div>
          <div style="padding:0.625rem;border:1px solid var(--um-divider,#d4d4d8);border-radius:8px">
            <strong>Visibility (639):</strong> <output id="sh-vis-out">visible</output>
          </div>
          <div style="padding:0.625rem;border:1px solid var(--um-divider,#d4d4d8);border-radius:8px">
            <strong>Idle 5s (640):</strong> <output id="sh-idle-out">active</output>
          </div>
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;font-size:0.875rem">
          <button type="button" id="sh-cd-start">${t.startTimer}</button>
          <button type="button" id="sh-cd-pause">${t.pauseTimer}</button>
          <button type="button" id="sh-cd-reset">${t.resetTimer}</button>
          <output id="sh-cd-out">15.0 s</output>
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;font-size:0.875rem">
          <button type="button" id="sh-tab-bump">${t.bumpTab}</button>
          <output id="sh-tab-out">counter: 0</output>
        </div>
      </div>
    `),
    section(t.scrollTitle, `
      <div style="inline-size:100%;max-inline-size:32rem;display:grid;gap:0.5rem">
        <div id="sh-scroll-box" style="block-size:7.5rem;overflow:auto;padding:0.75rem;border:1px solid var(--um-divider,#d4d4d8);border-radius:8px;background:var(--um-content1,#fff)">
          <div style="block-size:8rem">Scroll down to bring the target card into view…</div>
          <div id="sh-viewport-target" style="padding:0.5rem 0.75rem;border-radius:8px;border:1px dashed var(--um-primary,#006fee)">Target card observed by IntersectionObserver</div>
          <div style="block-size:8rem">Keep scrolling to test direction and throttling.</div>
        </div>
        <output id="sh-scroll-out" style="font-size:0.875rem">inView: false · y: 0 · dir: none · raw: 0 / throttled: 0</output>
      </div>
    `),
    section(t.deviceTitle, `
      <div style="inline-size:100%;max-inline-size:34rem;display:grid;gap:0.75rem">
        <div id="sh-fs-card" style="padding:0.75rem;border-radius:8px;border:1px solid var(--um-divider,#d4d4d8);background:var(--um-content1,#fff);display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap">
          <span id="sh-fs-status" style="font-size:0.875rem">Fullscreen: inactive</span>
          <button type="button" id="sh-fs-btn">${t.toggleFs}</button>
        </div>
        <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap">
          <button type="button" id="sh-share-btn">${t.shareBtn}</button>
          <output id="sh-share-out" style="font-size:0.875rem">Share status: idle</output>
        </div>
        <div id="sh-print-card" style="padding:0.75rem;border-radius:8px;border:1px solid var(--um-divider,#d4d4d8);background:var(--um-content1,#fff);display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap">
          <span style="font-size:0.875rem"><strong>Receipt #2026-42</strong> — Course enrollment confirmed</span>
          <button type="button" id="sh-print-btn">${t.printBtn}</button>
        </div>
        <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap">
          <button type="button" id="sh-blob-gen">${t.genPreview}</button>
          <button type="button" id="sh-blob-clear">${t.clearPreview}</button>
          <img id="sh-blob-img" alt="Generated preview" hidden style="inline-size:3rem;block-size:2rem;border-radius:6px;object-fit:cover" />
          <output id="sh-blob-out" style="font-size:0.875rem">No active object URL</output>
        </div>
      </div>
    `),
    section(t.speechTitle, `
      <div style="inline-size:100%;max-inline-size:34rem;display:grid;gap:0.75rem">
        <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap">
          <select id="sh-speech-lang" aria-label="Speech language">
            <option value="en-US">English (en-US)</option>
            <option value="uk-UA">Українська (uk-UA)</option>
          </select>
          <button type="button" id="sh-speech-speak">${t.speakBtn}</button>
          <button type="button" id="sh-speech-stop">${t.stopSpeak}</button>
          <output id="sh-speech-out" style="font-size:0.875rem"></output>
        </div>
        <div style="display:grid;gap:0.5rem;padding:0.75rem;border-radius:8px;border:1px solid var(--um-divider,#d4d4d8)">
          <label style="display:flex;gap:0.5rem;align-items:center;font-size:0.875rem">
            <input id="sh-dict-consent" type="checkbox" />
            <span>${t.allowAudio}</span>
          </label>
          <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap">
            <button type="button" id="sh-dict-start">${t.startDictation}</button>
            <button type="button" id="sh-dict-stop">${t.stopDictation}</button>
            <output id="sh-dict-out" style="font-size:0.875rem"></output>
          </div>
        </div>
      </div>
    `),
  )

  const q = <T extends HTMLElement>(selector: string) => container.querySelector<T>(selector)!

  // 1. Form draft (620) & unsaved changes (619)
  const formEl = q<HTMLFormElement>('#sh-draft-form')
  const titleInput = q<HTMLInputElement>('#sh-draft-title')
  const notesInput = q<HTMLTextAreaElement>('#sh-draft-notes')
  const draftBanner = q<HTMLElement>('#sh-draft-banner')
  const draftOffer = q<HTMLElement>('#sh-draft-offer')
  const draftStatus = q<HTMLOutputElement>('#sh-draft-status')

  const unsaved = createUnsavedChanges({
    message: getLocale() === 'uk' ? 'У формі є незбережений текст. Вийти?' : 'You have unsaved form text. Leave anyway?',
    confirm: () => false,
  })
  const draft = createFormDraft<{ title?: string; notes?: string }>({
    key: 'umstack:playground:course-draft',
    version: 1,
    maxAgeMs: 24 * 60 * 60 * 1000,
  })

  const renderDraft = () => {
    const ds = draft.getSnapshot()
    const us = unsaved.getSnapshot()
    draftBanner.hidden = !ds.hasDraft
    if (ds.hasDraft) {
      draftOffer.textContent = `Saved draft available (${ds.draft?.title || 'untitled'}).`
    }
    draftStatus.textContent = `${us.dirty ? 'Unsaved changes active' : 'Clean form'} · draft: ${ds.status} · storage: ${ds.storageStatus}`
  }
  renderDraft()
  cleanups.push(unsaved.subscribe(renderDraft), draft.subscribe(renderDraft), () => unsaved.dispose(), () => draft.dispose())

  const onFormInput = () => { unsaved.markDirty() }
  formEl.addEventListener('input', onFormInput)
  cleanups.push(() => formEl.removeEventListener('input', onFormInput))

  const onSaveDraft = () => {
    draft.saveForm(formEl)
    renderDraft()
  }
  const onRestoreDraft = () => {
    const restored = draft.restore()
    if (restored) {
      titleInput.value = String(restored.title ?? '')
      notesInput.value = String(restored.notes ?? '')
      unsaved.markDirty()
    }
  }
  const onDiscardDraft = () => { draft.discard() }
  const onTryLeave = async () => {
    const allowed = await unsaved.confirmLeave()
    draftStatus.textContent = allowed ? 'Navigation allowed (form is clean).' : 'In-app navigation blocked: unsaved text detected.'
  }
  const onMarkClean = () => {
    unsaved.markClean()
    draft.clear()
  }
  q('#sh-draft-save').addEventListener('click', onSaveDraft)
  q('#sh-draft-restore').addEventListener('click', onRestoreDraft)
  q('#sh-draft-discard').addEventListener('click', onDiscardDraft)
  q('#sh-leave-btn').addEventListener('click', onTryLeave)
  q('#sh-clean-btn').addEventListener('click', onMarkClean)
  cleanups.push(() => {
    q('#sh-draft-save').removeEventListener('click', onSaveDraft)
    q('#sh-draft-restore').removeEventListener('click', onRestoreDraft)
    q('#sh-draft-discard').removeEventListener('click', onDiscardDraft)
    q('#sh-leave-btn').removeEventListener('click', onTryLeave)
    q('#sh-clean-btn').removeEventListener('click', onMarkClean)
  })

  // 2. Single-flight async action (621) & delayed spinner (622)
  const actSpinner = q<HTMLElement>('#sh-act-spinner')
  const actStatus = q<HTMLOutputElement>('#sh-act-status')
  const delayed = createDelayedLoading({ delayMs: 200, minDurationMs: 400 })
  const action = createAsyncAction(async (mode: 'fast' | 'slow' | 'fail') => {
    const ms = mode === 'fast' ? 100 : 700
    await new Promise(resolve => { setTimeout(resolve, ms) })
    if (mode === 'fail') throw new Error('Server timeout')
    return `Completed (${mode})`
  })
  const renderAction = () => {
    const as = action.getSnapshot()
    delayed.setLoading(as.busy)
    const ds = delayed.getSnapshot()
    actSpinner.hidden = !ds.visible
    actStatus.textContent = `status: ${as.status} · runs: ${as.runCount} · spinner: ${ds.visible ? 'visible' : 'hidden'}${as.error instanceof Error ? ` · error: ${as.error.message}` : ''}`
  }
  renderAction()
  cleanups.push(action.subscribe(renderAction), delayed.subscribe(renderAction), () => action.dispose(), () => delayed.dispose())
  const onFast = () => { void action.run('fast') }
  const onSlow = () => { void action.run('slow') }
  const onFail = () => { void action.run('fail') }
  q('#sh-act-fast').addEventListener('click', onFast)
  q('#sh-act-slow').addEventListener('click', onSlow)
  q('#sh-act-fail').addEventListener('click', onFail)
  cleanups.push(() => {
    q('#sh-act-fast').removeEventListener('click', onFast)
    q('#sh-act-slow').removeEventListener('click', onSlow)
    q('#sh-act-fail').removeEventListener('click', onFail)
  })

  // 3. Undo & redo (623)
  const undoInput = q<HTMLInputElement>('#sh-undo-input')
  const undoBtn = q<HTMLButtonElement>('#sh-undo-btn')
  const redoBtn = q<HTMLButtonElement>('#sh-redo-btn')
  const undoStatus = q<HTMLOutputElement>('#sh-undo-status')
  const history = createUndoRedo(undoInput.value, { limit: 20, groupWindowMs: 500 })
  const renderUndo = () => {
    const hs = history.getSnapshot()
    if (undoInput.value !== hs.value) undoInput.value = hs.value
    undoBtn.disabled = !hs.canUndo
    redoBtn.disabled = !hs.canRedo
    undoStatus.textContent = `past: ${hs.pastCount} · future: ${hs.futureCount} (limit: 20, group: 500 ms)`
  }
  renderUndo()
  cleanups.push(history.subscribe(renderUndo), () => history.dispose())
  const onUndoInput = () => history.set(undoInput.value, { groupKey: 'notes' })
  const onUndoClick = () => { history.undo() }
  const onRedoClick = () => { history.redo() }
  const onUndoCommit = () => { history.commitGroup() }
  undoInput.addEventListener('input', onUndoInput)
  undoBtn.addEventListener('click', onUndoClick)
  redoBtn.addEventListener('click', onRedoClick)
  q('#sh-undo-commit').addEventListener('click', onUndoCommit)
  cleanups.push(() => {
    undoInput.removeEventListener('input', onUndoInput)
    undoBtn.removeEventListener('click', onUndoClick)
    redoBtn.removeEventListener('click', onRedoClick)
    q('#sh-undo-commit').removeEventListener('click', onUndoCommit)
  })

  // 4. Table URL state (624)
  const tblStatus = q<HTMLOutputElement>('#sh-tbl-status')
  const tableState = createTableUrlState({
    sortableColumns: ['name', 'credits'],
    filterKeys: ['status'],
    pageSizes: [10, 20, 50],
    maxPage: 20,
  })
  const renderTable = () => {
    const s = tableState.getSnapshot()
    tblStatus.textContent = `sort=${s.sort ? `${s.sort.column}:${s.sort.direction}` : 'none'} · filters=${JSON.stringify(s.filters)} · page=${s.page} · pageSize=${s.pageSize}`
  }
  renderTable()
  cleanups.push(tableState.subscribe(renderTable), () => tableState.dispose())
  const onTblName = () => tableState.toggleSort('name')
  const onTblCredits = () => tableState.toggleSort('credits')
  const onTblFilter = () => tableState.setFilter('status', 'active')
  const onTblClear = () => tableState.clearFilters()
  const onTblPage = () => tableState.setPage(tableState.getSnapshot().page + 1)
  const onTblBad = () => {
    window.history.replaceState(null, '', `${window.location.pathname}?sort=hacked&page=-9&pageSize=999${window.location.hash}`)
    tableState.syncFromLocation()
  }
  q('#sh-tbl-name').addEventListener('click', onTblName)
  q('#sh-tbl-credits').addEventListener('click', onTblCredits)
  q('#sh-tbl-filter').addEventListener('click', onTblFilter)
  q('#sh-tbl-clear').addEventListener('click', onTblClear)
  q('#sh-tbl-page').addEventListener('click', onTblPage)
  q('#sh-tbl-bad').addEventListener('click', onTblBad)
  cleanups.push(() => {
    q('#sh-tbl-name').removeEventListener('click', onTblName)
    q('#sh-tbl-credits').removeEventListener('click', onTblCredits)
    q('#sh-tbl-filter').removeEventListener('click', onTblFilter)
    q('#sh-tbl-clear').removeEventListener('click', onTblClear)
    q('#sh-tbl-page').removeEventListener('click', onTblPage)
    q('#sh-tbl-bad').removeEventListener('click', onTblBad)
  })

  // 5. Network (628), Visibility (639), Idle (640), Countdown (641), Cross-tab (642)
  const netOut = q<HTMLOutputElement>('#sh-net-out')
  const net = createNetworkStatus()
  const renderNet = () => {
    const n = net.getSnapshot()
    netOut.textContent = `${n.quality} (online=${String(n.online)}, connectionAPI=${String(n.connectionSupported)})`
  }
  renderNet()
  cleanups.push(net.subscribe(renderNet), () => net.dispose())

  const visOut = q<HTMLOutputElement>('#sh-vis-out')
  const vis = createPageVisibility()
  const renderVis = () => { visOut.textContent = vis.getSnapshot().state }
  renderVis()
  cleanups.push(vis.subscribe(renderVis), () => vis.dispose())

  const idleOut = q<HTMLOutputElement>('#sh-idle-out')
  const idle = createIdle({ timeoutMs: 5000 })
  const renderIdle = () => { idleOut.textContent = idle.getSnapshot().idle ? 'idle' : 'active' }
  renderIdle()
  cleanups.push(idle.subscribe(renderIdle), () => idle.dispose())

  const cdOut = q<HTMLOutputElement>('#sh-cd-out')
  const countdown = createCountdown({ durationMs: 15_000, intervalMs: 100 })
  const renderCd = () => {
    const cs = countdown.getSnapshot()
    cdOut.textContent = `${(cs.remainingMs / 1000).toFixed(1)} s (${cs.completed ? 'done' : cs.running ? 'running' : 'paused'})`
  }
  renderCd()
  cleanups.push(countdown.subscribe(renderCd), () => countdown.dispose())
  const onCdStart = () => countdown.start()
  const onCdPause = () => countdown.pause()
  const onCdReset = () => countdown.reset(15_000)
  q('#sh-cd-start').addEventListener('click', onCdStart)
  q('#sh-cd-pause').addEventListener('click', onCdPause)
  q('#sh-cd-reset').addEventListener('click', onCdReset)
  cleanups.push(() => {
    q('#sh-cd-start').removeEventListener('click', onCdStart)
    q('#sh-cd-pause').removeEventListener('click', onCdPause)
    q('#sh-cd-reset').removeEventListener('click', onCdReset)
  })

  const tabOut = q<HTMLOutputElement>('#sh-tab-out')
  const crossTab = createCrossTabState('umstack:playground:counter', { defaultValue: 0 })
  const renderTab = () => {
    const cs = crossTab.getSnapshot()
    tabOut.textContent = `counter: ${cs.value} (${cs.transport})`
  }
  renderTab()
  cleanups.push(crossTab.subscribe(renderTab), () => crossTab.dispose())
  const onTabBump = () => crossTab.set(prev => prev + 1)
  q('#sh-tab-bump').addEventListener('click', onTabBump)
  cleanups.push(() => q('#sh-tab-bump').removeEventListener('click', onTabBump))

  // 6. Viewport (629), Scroll position (630), Throttler (645)
  const scrollBox = q<HTMLElement>('#sh-scroll-box')
  const viewportTarget = q<HTMLElement>('#sh-viewport-target')
  const scrollOut = q<HTMLOutputElement>('#sh-scroll-out')
  let rawScrollEvents = 0
  let throttledScrollEvents = 0
  const viewport = createInViewport({ root: scrollBox, threshold: 0.25 })
  viewport.observe(viewportTarget)
  const scrollPos = createScrollPosition()
  scrollPos.observe(scrollBox)
  const renderScroll = () => {
    const vp = viewport.getSnapshot()
    const sp = scrollPos.getSnapshot()
    scrollOut.textContent = `inView: ${String(vp.inView)} · y: ${Math.round(sp.y)} · dir: ${sp.directionY} · raw: ${rawScrollEvents} / throttled: ${throttledScrollEvents}`
  }
  const throttler = createThrottle(() => {
    throttledScrollEvents += 1
    renderScroll()
  }, { intervalMs: 150, leading: true, trailing: true })
  const onRawScroll = () => {
    rawScrollEvents += 1
    throttler.call()
    renderScroll()
  }
  scrollBox.addEventListener('scroll', onRawScroll, { passive: true })
  renderScroll()
  cleanups.push(
    viewport.subscribe(renderScroll),
    scrollPos.subscribe(renderScroll),
    () => scrollBox.removeEventListener('scroll', onRawScroll),
    () => throttler.cancel(),
    () => viewport.dispose(),
    () => scrollPos.dispose(),
  )

  // 7. Fullscreen (638), Share (643), Print section (644), Object URL (646)
  const fsCard = q<HTMLElement>('#sh-fs-card')
  const fsStatus = q<HTMLElement>('#sh-fs-status')
  const fullscreen = createFullscreen({ target: () => fsCard })
  const renderFs = () => {
    const fs = fullscreen.getSnapshot()
    fsStatus.textContent = fs.supported
      ? `Fullscreen: ${fs.isFullscreen ? 'active' : 'inactive'}`
      : 'Fullscreen: not supported in this browser'
  }
  renderFs()
  cleanups.push(fullscreen.subscribe(renderFs), () => fullscreen.dispose())
  const onFsToggle = () => { void fullscreen.toggle() }
  q('#sh-fs-btn').addEventListener('click', onFsToggle)
  cleanups.push(() => q('#sh-fs-btn').removeEventListener('click', onFsToggle))

  const shareOut = q<HTMLOutputElement>('#sh-share-out')
  const share = createShare({ resetDelayMs: 2000 })
  const renderShare = () => {
    const ss = share.getSnapshot()
    shareOut.textContent = `Share status: ${ss.status} (native=${String(ss.nativeSupported)})`
  }
  renderShare()
  cleanups.push(share.subscribe(renderShare), () => share.dispose())
  const onShareClick = () => {
    void share.share({ title: 'umstack Hooks', text: 'Shared state hooks demo', url: window.location.href })
  }
  q('#sh-share-btn').addEventListener('click', onShareClick)
  cleanups.push(() => q('#sh-share-btn').removeEventListener('click', onShareClick))

  const printCard = q<HTMLElement>('#sh-print-card')
  const printCtrl = createPrintSection({ target: () => printCard, documentTitle: 'Receipt #2026-42' })
  const onPrintClick = () => { printCtrl.print() }
  q('#sh-print-btn').addEventListener('click', onPrintClick)
  cleanups.push(() => q('#sh-print-btn').removeEventListener('click', onPrintClick), () => printCtrl.dispose())

  const blobImg = q<HTMLImageElement>('#sh-blob-img')
  const blobOut = q<HTMLOutputElement>('#sh-blob-out')
  const objectUrl = createObjectUrl()
  let blobCount = 0
  const renderBlob = () => {
    const os = objectUrl.getSnapshot()
    if (os.url) {
      blobImg.src = os.url
      blobImg.hidden = false
      blobOut.textContent = `Active URL #${blobCount} (previous auto-revoked)`
    } else {
      blobImg.removeAttribute('src')
      blobImg.hidden = true
      blobOut.textContent = 'No active object URL'
    }
  }
  renderBlob()
  cleanups.push(objectUrl.subscribe(renderBlob), () => objectUrl.dispose())
  const onGenBlob = () => {
    blobCount += 1
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64"><rect width="96" height="64" rx="8" fill="#006fee"/><text x="48" y="38" fill="#fff" text-anchor="middle" font-size="18">#${blobCount}</text></svg>`
    objectUrl.setSource(new Blob([svg], { type: 'image/svg+xml' }))
  }
  const onClearBlob = () => objectUrl.revoke()
  q('#sh-blob-gen').addEventListener('click', onGenBlob)
  q('#sh-blob-clear').addEventListener('click', onClearBlob)
  cleanups.push(() => {
    q('#sh-blob-gen').removeEventListener('click', onGenBlob)
    q('#sh-blob-clear').removeEventListener('click', onClearBlob)
  })

  // 8. Speech synthesis (647) & Dictation (648)
  const speechLang = q<HTMLSelectElement>('#sh-speech-lang')
  const speechOut = q<HTMLOutputElement>('#sh-speech-out')
  const speech = createSpeechSynthesis({ lang: speechLang.value })
  const renderSpeech = () => {
    const ss = speech.getSnapshot()
    speechOut.textContent = ss.available
      ? `status: ${ss.status} · voice: ${ss.selectedVoice?.name ?? 'no matching voice'} (${ss.matchingVoices.length})`
      : 'Speech synthesis is not available in this browser.'
  }
  renderSpeech()
  cleanups.push(speech.subscribe(renderSpeech), () => speech.dispose())
  const onLangChange = () => speech.setLang(speechLang.value)
  const onSpeak = () => {
    const sample = speechLang.value.startsWith('uk')
      ? 'Вітаємо у бібліотеці хуків umstack.'
      : 'Welcome to the umstack state hooks playground.'
    speech.speak(sample)
  }
  const onStopSpeak = () => speech.cancel()
  speechLang.addEventListener('change', onLangChange)
  q('#sh-speech-speak').addEventListener('click', onSpeak)
  q('#sh-speech-stop').addEventListener('click', onStopSpeak)
  cleanups.push(() => {
    speechLang.removeEventListener('change', onLangChange)
    q('#sh-speech-speak').removeEventListener('click', onSpeak)
    q('#sh-speech-stop').removeEventListener('click', onStopSpeak)
  })

  const dictConsent = q<HTMLInputElement>('#sh-dict-consent')
  const dictOut = q<HTMLOutputElement>('#sh-dict-out')
  const dictation = createDictation({ lang: getLocale() === 'uk' ? 'uk-UA' : 'en-US' })
  const renderDictation = () => {
    const ds = dictation.getSnapshot()
    dictOut.textContent = ds.supported
      ? `status: ${ds.status} · location: ${ds.processingLocation} · onDevice: ${String(ds.onDevice)}${ds.transcript ? ` · "${ds.transcript}"` : ''}`
      : 'Dictation (SpeechRecognition) is not supported in this browser.'
  }
  renderDictation()
  cleanups.push(dictation.subscribe(renderDictation), () => dictation.dispose())
  const onConsentChange = () => {
    if (dictConsent.checked) dictation.acknowledgeDisclosure()
    else dictation.revokeDisclosure()
  }
  const onDictStart = () => { dictation.start() }
  const onDictStop = () => { dictation.stop() }
  dictConsent.addEventListener('change', onConsentChange)
  q('#sh-dict-start').addEventListener('click', onDictStart)
  q('#sh-dict-stop').addEventListener('click', onDictStop)
  cleanups.push(() => {
    dictConsent.removeEventListener('change', onConsentChange)
    q('#sh-dict-start').removeEventListener('click', onDictStart)
    q('#sh-dict-stop').removeEventListener('click', onDictStop)
  })

  return () => {
    for (const cleanup of cleanups) cleanup()
  }
}
