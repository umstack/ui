import {
  createAsyncAction,
  createCountdownTimer,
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
    draftTitle: 'Form draft & unsaved-changes guard',
    courseLabel: 'Course title',
    notesLabel: 'Syllabus notes',
    passwordLabel: 'Instructor PIN (never saved)',
    fileLabel: 'Attachment (never saved)',
    saveDraft: 'Save draft',
    restoreDraft: 'Restore draft',
    discardDraft: 'Discard draft',
    tryLeave: 'Try in-app leave',
    markSaved: 'Mark saved',
    actionTitle: 'Single-flight action & delayed spinner',
    runFast: 'Run fast (100 ms — no blink)',
    runSlow: 'Run slow (700 ms — click twice)',
    runFail: 'Simulate failure',
    undoTitle: 'Undo & redo with grouping and limit',
    undoPlaceholder: 'Type fast to group edits into one step…',
    undo: 'Undo',
    redo: 'Redo',
    commit: 'Commit step',
    tableTitle: 'Table state in URL address',
    sortName: 'Toggle sort: name',
    sortCredits: 'Toggle sort: credits',
    filterActive: 'Filter: active',
    clearFilter: 'Clear filter',
    nextPage: 'Next page',
    badUrl: 'Test invalid URL params',
    envTitle: 'Connection, visibility, idle, wall-clock countdown & cross-tab sync',
    startTimer: 'Start 15 s countdown',
    pauseTimer: 'Pause',
    resetTimer: 'Reset',
    bumpTab: 'Broadcast +1 to tabs',
    scrollTitle: 'Viewport visibility, scroll direction & throttled callback',
    deviceTitle: 'Fullscreen, system share, print section & object URL previews',
    toggleFs: 'Toggle fullscreen',
    shareBtn: 'Share course link',
    printBtn: 'Print receipt only',
    genPreview: 'Generate preview image',
    clearPreview: 'Revoke preview',
    speechTitle: 'Speech synthesis & privacy-gated dictation',
    speakBtn: 'Speak aloud',
    stopSpeak: 'Stop',
    allowAudio: 'I understand audio may be sent for recognition',
    startDictation: 'Start dictation',
    stopDictation: 'Stop dictation',
    cleanForm: 'Clean form',
    dirtyForm: 'Unsaved changes active',
    draftState: (form: string, draft: string, storage: string) => `${form} · draft: ${draft} · storage: ${storage}`,
    draftOffer: (title: string) => `Saved draft available (${title || 'untitled'}).`,
    titleExample: 'Linear Algebra',
    notesExample: 'Week 1 syllabus…',
    leaveMessage: 'You have unsaved form text. Leave anyway?',
    leaveAllowed: 'Navigation allowed (form is clean).',
    leaveBlocked: 'In-app navigation blocked: unsaved text detected.',
    loading: 'Loading…',
    serverTimeout: 'Server timeout',
    actionState: (status: string, runs: number, spinner: boolean, error: string) =>
      `status: ${status} · runs: ${runs} · spinner: ${spinner ? 'visible' : 'hidden'}${error ? ` · error: ${error}` : ''}`,
    undoText: 'Draft syllabus',
    undoState: (past: number, future: number) => `past: ${past} · future: ${future} (limit: 20, group: 500 ms)`,
    network: 'Network',
    visibility: 'Visibility',
    idle: 'Idle 5 s',
    networkState: (quality: string, online: string, supported: string) => `${quality} (online=${online}, connectionAPI=${supported})`,
    tab: { visible: 'visible', hidden: 'hidden' },
    idleState: { idle: 'idle', active: 'active' },
    timer: (seconds: string, state: 'done' | 'running' | 'paused') => `${seconds} s (${state})`,
    counter: (value: number, transport: string) => `counter: ${value} (${transport})`,
    scrollStart: 'Scroll down to bring the target card into view…',
    scrollTarget: 'Target card observed by IntersectionObserver',
    scrollEnd: 'Keep scrolling to test direction and throttling.',
    scrollState: (inView: boolean, y: number, direction: string, raw: number, throttled: number) =>
      `inView: ${inView} · y: ${y} · dir: ${direction} · raw: ${raw} / throttled: ${throttled}`,
    fsState: { on: 'Fullscreen: active', off: 'Fullscreen: inactive', missing: 'Fullscreen: not supported in this browser' },
    shareState: (status: string, native: boolean) => `Share status: ${status} (native=${native})`,
    receipt: '<strong>Receipt #2026-42</strong>: course enrollment confirmed',
    receiptTitle: 'Receipt #2026-42',
    previewAlt: 'Generated preview',
    previewOn: (count: number) => `Active URL #${count} (previous auto-revoked)`,
    previewOff: 'No active object URL',
    speechLang: 'Speech language',
    speechState: (status: string, voice: string | undefined, count: number) =>
      `status: ${status} · voice: ${voice ?? 'no matching voice'} (${count})`,
    speechMissing: 'Speech synthesis is not available in this browser. Try another browser.',
    dictationState: (status: string, place: string, transcript: string) =>
      `status: ${status} · location: ${place}${transcript ? ` · “${transcript}”` : ''}`,
    dictationMissing: 'Dictation (SpeechRecognition) is not supported in this browser.',
  },
  uk: {
    draftTitle: 'Чернетка форми та попередження про незбережені зміни',
    courseLabel: 'Назва курсу',
    notesLabel: 'Нотатки до програми',
    passwordLabel: 'PIN викладача (ніколи не зберігається)',
    fileLabel: 'Файл (ніколи не зберігається)',
    saveDraft: 'Зберегти чернетку',
    restoreDraft: 'Відновити чернетку',
    discardDraft: 'Відхилити чернетку',
    tryLeave: 'Спробувати перейти',
    markSaved: 'Позначити збереженим',
    actionTitle: 'Дія без повторного запуску та індикатор із затримкою',
    runFast: 'Швидка дія (100 мс, індикатор не блимає)',
    runSlow: 'Повільна дія (700 мс, натисніть двічі)',
    runFail: 'Показати помилку',
    undoTitle: 'Скасування та повторення змін',
    undoPlaceholder: 'Швидкі зміни стають одним кроком…',
    undo: 'Скасувати',
    redo: 'Повторити',
    commit: 'Завершити крок',
    tableTitle: 'Стан таблиці в адресі сторінки',
    sortName: 'Сортування: назва',
    sortCredits: 'Сортування: кредити',
    filterActive: 'Фільтр: активні',
    clearFilter: 'Скинути фільтр',
    nextPage: 'Наступна сторінка',
    badUrl: 'Відкрити хибну адресу',
    envTitle: 'З’єднання, вкладка, бездіяльність, відлік часу та спільний лічильник',
    startTimer: 'Відлік 15 секунд',
    pauseTimer: 'Пауза',
    resetTimer: 'Скинути',
    bumpTab: 'Додати 1 у всіх вкладках',
    scrollTitle: 'Елемент на екрані, напрямок прокручування та рідші виклики',
    deviceTitle: 'Повний екран, поширення, друк частини сторінки та перегляд зображень',
    toggleFs: 'Повний екран',
    shareBtn: 'Поділитися посиланням',
    printBtn: 'Надрукувати лише квитанцію',
    genPreview: 'Створити зображення',
    clearPreview: 'Прибрати зображення',
    speechTitle: 'Читання вголос і диктування зі згодою',
    speakBtn: 'Прочитати вголос',
    stopSpeak: 'Зупинити',
    allowAudio: 'Розумію, що звук може надсилатися на сервер розпізнавання',
    startDictation: 'Почати диктування',
    stopDictation: 'Зупинити диктування',
    cleanForm: 'Усе збережено',
    dirtyForm: 'Є незбережені зміни',
    draftState: (form: string, draft: string, storage: string) => `${form} · чернетка: ${draft} · сховище: ${storage}`,
    draftOffer: (title: string) => `Є збережена чернетка (${title || 'без назви'}).`,
    titleExample: 'Лінійна алгебра',
    notesExample: 'Програма першого тижня…',
    leaveMessage: 'У формі є незбережений текст. Вийти?',
    leaveAllowed: 'Можна переходити: усе збережено.',
    leaveBlocked: 'Перехід зупинено: є незбережений текст.',
    loading: 'Завантаження…',
    serverTimeout: 'сервер не відповів вчасно',
    actionState: (status: string, runs: number, spinner: boolean, error: string) =>
      `стан: ${status} · запусків: ${runs} · індикатор ${spinner ? 'видно' : 'приховано'}${error ? ` · помилка: ${error}` : ''}`,
    undoText: 'Чернетка програми',
    undoState: (past: number, future: number) => `назад: ${past} · вперед: ${future} (до 20 кроків, зміни за 500 мс разом)`,
    network: 'З’єднання',
    visibility: 'Вкладка',
    idle: 'Бездіяльність 5 с',
    networkState: (quality: string, online: string, supported: string) => `${quality} (online=${online}, connectionAPI=${supported})`,
    tab: { visible: 'відкрита', hidden: 'у фоні' },
    idleState: { idle: 'немає дій', active: 'ви активні' },
    timer: (seconds: string, state: 'done' | 'running' | 'paused') =>
      `${seconds} с (${{ done: 'завершено', running: 'триває', paused: 'пауза' }[state]})`,
    counter: (value: number, transport: string) => `лічильник: ${value} (${transport})`,
    scrollStart: 'Прокрутіть униз, щоб побачити картку…',
    scrollTarget: 'Картка, за якою стежить IntersectionObserver',
    scrollEnd: 'Прокручуйте далі, щоб перевірити напрямок.',
    scrollState: (inView: boolean, y: number, direction: string, raw: number, throttled: number) =>
      `картку ${inView ? 'видно' : 'не видно'} · y: ${y} · напрямок: ${{ up: 'вгору', down: 'вниз' }[direction] ?? 'немає'} · подій: ${raw} / викликів: ${throttled}`,
    fsState: { on: 'Повний екран увімкнено', off: 'Повний екран вимкнено', missing: 'Цей браузер не підтримує повний екран' },
    shareState: (status: string, native: boolean) => `Стан: ${status} · системне меню ${native ? 'є' : 'відсутнє'}`,
    receipt: '<strong>Квитанція № 2026-42</strong>: запис на курс підтверджено',
    receiptTitle: 'Квитанція № 2026-42',
    previewAlt: 'Створене зображення',
    previewOn: (count: number) => `Зображення № ${count} (пам’ять попереднього звільнено)`,
    previewOff: 'Зображення немає',
    speechLang: 'Мова читання',
    speechState: (status: string, voice: string | undefined, count: number) =>
      `стан: ${status} · голос: ${voice ?? 'немає відповідного'} (${count})`,
    speechMissing: 'Цей браузер не вміє читати вголос.',
    dictationState: (status: string, place: string, transcript: string) =>
      `стан: ${status} · обробка: ${{ 'on-device': 'на пристрої', cloud: 'на сервері' }[place] ?? 'невідомо'}${transcript ? ` · «${transcript}»` : ''}`,
    dictationMissing: 'У цьому браузері немає диктування.',
  },
} as const

/**
 * Live demo of the framework-free controllers behind the 20 state hooks.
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
          <input id="sh-draft-title" name="title" type="text" value="" placeholder="${t.titleExample}" />
        </label>
        <label style="display:grid;gap:0.25rem;font-size:0.875rem">
          <span>${t.notesLabel}</span>
          <textarea id="sh-draft-notes" name="notes" rows="2" placeholder="${t.notesExample}"></textarea>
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
        <output id="sh-draft-status" aria-live="polite" style="font-size:0.875rem"></output>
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
          <span id="sh-act-spinner" hidden style="padding:0.25rem 0.5rem;border-radius:999px;background:var(--um-primary,#006fee);color:#fff">${t.loading}</span>
          <output id="sh-act-status" aria-live="polite"></output>
        </div>
      </div>
    `),
    section(t.undoTitle, `
      <div style="inline-size:100%;max-inline-size:32rem;display:grid;gap:0.5rem">
        <input id="sh-undo-input" type="text" value="${t.undoText}" placeholder="${t.undoPlaceholder}" />
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center">
          <button type="button" id="sh-undo-btn">${t.undo}</button>
          <button type="button" id="sh-redo-btn">${t.redo}</button>
          <button type="button" id="sh-undo-commit">${t.commit}</button>
          <output id="sh-undo-status" style="font-size:0.875rem"></output>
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
            <strong>${t.network}:</strong> <output id="sh-net-out"></output>
          </div>
          <div style="padding:0.625rem;border:1px solid var(--um-divider,#d4d4d8);border-radius:8px">
            <strong>${t.visibility}:</strong> <output id="sh-vis-out"></output>
          </div>
          <div style="padding:0.625rem;border:1px solid var(--um-divider,#d4d4d8);border-radius:8px">
            <strong>${t.idle}:</strong> <output id="sh-idle-out"></output>
          </div>
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;font-size:0.875rem">
          <button type="button" id="sh-cd-start">${t.startTimer}</button>
          <button type="button" id="sh-cd-pause">${t.pauseTimer}</button>
          <button type="button" id="sh-cd-reset">${t.resetTimer}</button>
          <output id="sh-cd-out"></output>
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;font-size:0.875rem">
          <button type="button" id="sh-tab-bump">${t.bumpTab}</button>
          <output id="sh-tab-out"></output>
        </div>
      </div>
    `),
    section(t.scrollTitle, `
      <div style="inline-size:100%;max-inline-size:32rem;display:grid;gap:0.5rem">
        <div id="sh-scroll-box" style="block-size:7.5rem;overflow:auto;padding:0.75rem;border:1px solid var(--um-divider,#d4d4d8);border-radius:8px;background:var(--um-content1,#fff)">
          <div style="block-size:8rem">${t.scrollStart}</div>
          <div id="sh-viewport-target" style="padding:0.5rem 0.75rem;border-radius:8px;border:1px dashed var(--um-primary,#006fee)">${t.scrollTarget}</div>
          <div style="block-size:8rem">${t.scrollEnd}</div>
        </div>
        <output id="sh-scroll-out" style="font-size:0.875rem"></output>
      </div>
    `),
    section(t.deviceTitle, `
      <div style="inline-size:100%;max-inline-size:34rem;display:grid;gap:0.75rem">
        <div id="sh-fs-card" style="padding:0.75rem;border-radius:8px;border:1px solid var(--um-divider,#d4d4d8);background:var(--um-content1,#fff);display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap">
          <span id="sh-fs-status" style="font-size:0.875rem"></span>
          <button type="button" id="sh-fs-btn">${t.toggleFs}</button>
        </div>
        <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap">
          <button type="button" id="sh-share-btn">${t.shareBtn}</button>
          <output id="sh-share-out" style="font-size:0.875rem"></output>
        </div>
        <div id="sh-print-card" style="padding:0.75rem;border-radius:8px;border:1px solid var(--um-divider,#d4d4d8);background:var(--um-content1,#fff);display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap">
          <span style="font-size:0.875rem">${t.receipt}</span>
          <button type="button" id="sh-print-btn">${t.printBtn}</button>
        </div>
        <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap">
          <button type="button" id="sh-blob-gen">${t.genPreview}</button>
          <button type="button" id="sh-blob-clear">${t.clearPreview}</button>
          <img id="sh-blob-img" alt="${t.previewAlt}" hidden style="inline-size:3rem;block-size:2rem;border-radius:6px;object-fit:cover" />
          <output id="sh-blob-out" style="font-size:0.875rem"></output>
        </div>
      </div>
    `),
    section(t.speechTitle, `
      <div style="inline-size:100%;max-inline-size:34rem;display:grid;gap:0.75rem">
        <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap">
          <select id="sh-speech-lang" aria-label="${t.speechLang}">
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

  // 1. Form draft & unsaved changes
  const formEl = q<HTMLFormElement>('#sh-draft-form')
  const titleInput = q<HTMLInputElement>('#sh-draft-title')
  const notesInput = q<HTMLTextAreaElement>('#sh-draft-notes')
  const draftBanner = q<HTMLElement>('#sh-draft-banner')
  const draftOffer = q<HTMLElement>('#sh-draft-offer')
  const draftStatus = q<HTMLOutputElement>('#sh-draft-status')

  const unsaved = createUnsavedChanges({
    message: t.leaveMessage,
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
    if (ds.hasDraft) draftOffer.textContent = t.draftOffer(ds.draft?.title ?? '')
    draftStatus.textContent = t.draftState(us.dirty ? t.dirtyForm : t.cleanForm, ds.status, ds.storageStatus)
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
    draftStatus.textContent = allowed ? t.leaveAllowed : t.leaveBlocked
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

  // 2. Single-flight async action & delayed spinner
  const actSpinner = q<HTMLElement>('#sh-act-spinner')
  const actStatus = q<HTMLOutputElement>('#sh-act-status')
  const delayed = createDelayedLoading({ delayMs: 200, minDurationMs: 400 })
  const action = createAsyncAction(async (mode: 'fast' | 'slow' | 'fail') => {
    const ms = mode === 'fast' ? 100 : 700
    await new Promise(resolve => { setTimeout(resolve, ms) })
    if (mode === 'fail') throw new Error(t.serverTimeout)
    return `Completed (${mode})`
  })
  const renderAction = () => {
    const as = action.getSnapshot()
    delayed.setLoading(as.busy)
    const ds = delayed.getSnapshot()
    actSpinner.hidden = !ds.visible
    actStatus.textContent = t.actionState(as.status, as.runCount, ds.visible, as.error instanceof Error ? as.error.message : '')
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

  // 3. Undo & redo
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
    undoStatus.textContent = t.undoState(hs.pastCount, hs.futureCount)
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

  // 4. Table URL state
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

  // 5. Network, Visibility, Idle, Countdown, Cross-tab
  const netOut = q<HTMLOutputElement>('#sh-net-out')
  const net = createNetworkStatus()
  const renderNet = () => {
    const n = net.getSnapshot()
    netOut.textContent = t.networkState(n.quality, String(n.online), String(n.connectionSupported))
  }
  renderNet()
  cleanups.push(net.subscribe(renderNet), () => net.dispose())

  const visOut = q<HTMLOutputElement>('#sh-vis-out')
  const vis = createPageVisibility()
  const renderVis = () => { visOut.textContent = t.tab[vis.getSnapshot().state] }
  renderVis()
  cleanups.push(vis.subscribe(renderVis), () => vis.dispose())

  const idleOut = q<HTMLOutputElement>('#sh-idle-out')
  const idle = createIdle({ timeoutMs: 5000 })
  const renderIdle = () => { idleOut.textContent = idle.getSnapshot().idle ? t.idleState.idle : t.idleState.active }
  renderIdle()
  cleanups.push(idle.subscribe(renderIdle), () => idle.dispose())

  const cdOut = q<HTMLOutputElement>('#sh-cd-out')
  const countdown = createCountdownTimer({ durationMs: 15_000, intervalMs: 100 })
  const renderCd = () => {
    const cs = countdown.getSnapshot()
    cdOut.textContent = t.timer((cs.remainingMs / 1000).toFixed(1), cs.completed ? 'done' : cs.running ? 'running' : 'paused')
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
    tabOut.textContent = t.counter(cs.value, cs.transport)
  }
  renderTab()
  cleanups.push(crossTab.subscribe(renderTab), () => crossTab.dispose())
  const onTabBump = () => crossTab.set(prev => prev + 1)
  q('#sh-tab-bump').addEventListener('click', onTabBump)
  cleanups.push(() => q('#sh-tab-bump').removeEventListener('click', onTabBump))

  // 6. Viewport, Scroll position, Throttler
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
    scrollOut.textContent = t.scrollState(vp.inView, Math.round(sp.y), sp.directionY, rawScrollEvents, throttledScrollEvents)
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

  // 7. Fullscreen, Share, Print section, Object URL
  const fsCard = q<HTMLElement>('#sh-fs-card')
  const fsStatus = q<HTMLElement>('#sh-fs-status')
  const fullscreen = createFullscreen({ target: () => fsCard })
  const renderFs = () => {
    const fs = fullscreen.getSnapshot()
    fsStatus.textContent = !fs.supported ? t.fsState.missing : fs.isFullscreen ? t.fsState.on : t.fsState.off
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
    shareOut.textContent = t.shareState(ss.status, ss.nativeSupported)
  }
  renderShare()
  cleanups.push(share.subscribe(renderShare), () => share.dispose())
  const onShareClick = () => {
    void share.share({ title: 'umstack Hooks', text: 'Shared state hooks demo', url: window.location.href })
  }
  q('#sh-share-btn').addEventListener('click', onShareClick)
  cleanups.push(() => q('#sh-share-btn').removeEventListener('click', onShareClick))

  const printCard = q<HTMLElement>('#sh-print-card')
  const printCtrl = createPrintSection({ target: () => printCard, documentTitle: t.receiptTitle })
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
      blobOut.textContent = t.previewOn(blobCount)
    } else {
      blobImg.removeAttribute('src')
      blobImg.hidden = true
      blobOut.textContent = t.previewOff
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

  // 8. Speech synthesis & Dictation
  const speechLang = q<HTMLSelectElement>('#sh-speech-lang')
  const speechOut = q<HTMLOutputElement>('#sh-speech-out')
  const speech = createSpeechSynthesis({ lang: speechLang.value })
  const renderSpeech = () => {
    const ss = speech.getSnapshot()
    speechOut.textContent = ss.available
      ? t.speechState(ss.status, ss.selectedVoice?.name, ss.matchingVoices.length)
      : t.speechMissing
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
      ? t.dictationState(ds.status, ds.processingLocation, ds.transcript)
      : t.dictationMissing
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
