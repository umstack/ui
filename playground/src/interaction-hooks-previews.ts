import {
  PresenceController,
  RowSelection,
  lockScroll,
  observeDrag,
  observeLongPress,
  observePageDrop,
  observePasteImage,
  observeRovingFocus,
  observeSwipe,
  observeVisualViewport,
  trapFocus,
} from '@umstack/core'
import { getLocale } from './i18n'
import { section, showcase } from './showcase'

const COPY = {
  en: {
    rowTitle: 'Multi-row selection with Shift ranges (RowSelection)',
    rowSelectAll: 'Select all',
    rowFilter: 'Toggle filter',
    rowClear: 'Clear',
    rowHint: 'Click a row, then Shift+click another row to select or deselect a range. Row 3 is disabled.',
    rovingTitle: 'Roving focus toolbar & RTL (observeRovingFocus)',
    rovingHint: 'Tab enters once; use Arrow keys, Home, and End to move focus while skipping disabled buttons.',
    rovingRtl: 'Toggle RTL',
    trapTitle: 'Non-modal focus trap (trapFocus)',
    trapToggle: 'Activate focus trap',
    trapRelease: 'Release trap (Esc)',
    trapHint: 'Tab wraps inside this panel and Escape returns focus to the toggle button.',
    lockTitle: 'Scroll lock without layout jump (lockScroll)',
    lockBtn: 'Lock page scroll',
    lockUnlock: 'Unlock page scroll',
    lockSecond: 'Stack second lock',
    lockReleaseSecond: 'Release second lock',
    viewportTitle: 'Visual viewport & mobile keyboard (observeVisualViewport)',
    longPressTitle: 'Long press with move cancel & keyboard (observeLongPress)',
    longPressBtn: 'Hold 500 ms (pointer or Space/Enter)',
    swipeTitle: 'Swipe direction without breaking scroll (observeSwipe)',
    swipeHint: 'Swipe left or right inside the card. Vertical scrolling stays native.',
    dragTitle: 'Accessible mouse, touch & keyboard drag (observeDrag)',
    dragBtn: 'Drag card (pointer or Space/Enter + arrows)',
    dragReset: 'Reset offset',
    dropTitle: 'Page file drop & clipboard image paste (observePageDrop, observePasteImage)',
    dropHint: 'Drag image or PDF files anywhere onto this page, or paste an image from the clipboard (Ctrl/Cmd+V).',
    dropOverlay: 'Drop image or PDF files anywhere to upload',
    presenceTitle: 'Closing animation presence (PresenceController)',
    presenceToggle: 'Toggle animated notice',
    presenceNotice: 'Notice stays mounted until its closing animation ends (instant under reduced motion).',
  },
  uk: {
    rowTitle: 'Вибір багатьох рядків із діапазонами Shift (RowSelection)',
    rowSelectAll: 'Вибрати всі',
    rowFilter: 'Перемкнути фільтр',
    rowClear: 'Очистити',
    rowHint: 'Натисніть рядок, а потім Shift+клік на інший для діапазону. Рядок 3 вимкнено.',
    rovingTitle: 'Переміщення фокусу стрілками та RTL (observeRovingFocus)',
    rovingHint: 'Одна зупинка Tab на групу; стрілки, Home і End пропускають вимкнені кнопки.',
    rovingRtl: 'Перемкнути RTL',
    trapTitle: 'Утримання фокусу в немодальній ділянці (trapFocus)',
    trapToggle: 'Увімкнути пастку фокусу',
    trapRelease: 'Звільнити фокус (Esc)',
    trapHint: 'Tab замикається всередині панелі, а Escape повертає фокус на кнопку.',
    lockTitle: 'Блокування прокручування без стрибка (lockScroll)',
    lockBtn: 'Заблокувати прокручування',
    lockUnlock: 'Розблокувати прокручування',
    lockSecond: 'Додати друге блокування',
    lockReleaseSecond: 'Зняти друге блокування',
    viewportTitle: 'Видима область і мобільна клавіатура (observeVisualViewport)',
    longPressTitle: 'Довге натискання зі скасуванням рухом і клавіатурою (observeLongPress)',
    longPressBtn: 'Утримуйте 500 мс (вказівник або Space/Enter)',
    swipeTitle: 'Напрямок свайпу без ламання прокручування (observeSwipe)',
    swipeHint: 'Проведіть ліворуч або праворуч по картці. Вертикальне прокручування залишається нативним.',
    dragTitle: 'Перетягування мишею, дотиком і клавіатурою (observeDrag)',
    dragBtn: 'Перетягніть картку (вказівник або Space/Enter + стрілки)',
    dragReset: 'Скинути зсув',
    dropTitle: 'Перетягування файлів на сторінку та вставка фото (observePageDrop, observePasteImage)',
    dropHint: 'Перетягніть зображення або PDF на сторінку чи вставте картинку з буфера (Ctrl/Cmd+V).',
    dropOverlay: 'Відпустіть зображення або PDF-файли для завантаження',
    presenceTitle: 'Утримання елемента до кінця анімації закриття (PresenceController)',
    presenceToggle: 'Перемкнути анімоване повідомлення',
    presenceNotice: 'Елемент залишається в DOM до завершення анімації закриття (миттєво при reduced motion).',
  },
} as const

interface DemoRow {
  id: string
  title: string
  disabled?: boolean
}

const ALL_ROWS: DemoRow[] = [
  { id: 'syllabus', title: 'Algebra syllabus' },
  { id: 'lab-1', title: 'Lab 1: Vectors' },
  { id: 'archived', title: 'Archived midterm (disabled)', disabled: true },
  { id: 'lab-2', title: 'Lab 2: Matrices' },
  { id: 'exam', title: 'Final exam rubric' },
]

export function interactionHooksPreview(c: HTMLElement): () => void {
  const t = COPY[getLocale() === 'uk' ? 'uk' : 'en']
  const cleanups: (() => void)[] = []

  c.innerHTML = showcase(
    section(t.rowTitle, `
      <div style="inline-size:100%;max-inline-size:32rem;display:flex;flex-direction:column;gap:0.625rem">
        <p style="margin:0;font-size:0.875rem;color:var(--um-default-600,#52525b)">${t.rowHint}</p>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center">
          <label style="display:inline-flex;align-items:center;gap:0.375rem;min-block-size:2rem;cursor:pointer">
            <input id="ih-row-all" type="checkbox" />
            <span>${t.rowSelectAll}</span>
          </label>
          <button id="ih-row-filter" type="button" class="btn" data-variant="bordered" data-size="sm">${t.rowFilter}</button>
          <button id="ih-row-clear" type="button" class="btn" data-variant="flat" data-size="sm">${t.rowClear}</button>
        </div>
        <div id="ih-row-list" role="group" aria-label="Course rows" style="display:flex;flex-direction:column;gap:0.25rem"></div>
        <output id="ih-row-status" aria-live="polite" style="font-size:0.875rem">Selected: 0</output>
      </div>
    `),
    section(t.rovingTitle, `
      <div style="inline-size:100%;max-inline-size:32rem;display:flex;flex-direction:column;gap:0.625rem">
        <p style="margin:0;font-size:0.875rem;color:var(--um-default-600,#52525b)">${t.rovingHint}</p>
        <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap">
          <div id="ih-roving-group" role="toolbar" aria-label="Formatting" style="display:flex;gap:0.375rem;flex-wrap:wrap;padding:0.5rem;border:1px solid var(--um-default-300,#d4d4d8);border-radius:10px;background:var(--um-content1,#ffffff)">
            <button type="button" class="btn" data-variant="flat" data-size="sm">Bold</button>
            <button type="button" class="btn" data-variant="flat" data-size="sm" disabled>Italic</button>
            <button type="button" class="btn" data-variant="flat" data-size="sm">Underline</button>
            <button type="button" class="btn" data-variant="flat" data-size="sm">Code</button>
          </div>
          <button id="ih-roving-rtl" type="button" class="btn" data-variant="bordered" data-size="sm">${t.rovingRtl}</button>
        </div>
        <output id="ih-roving-status" style="font-size:0.875rem">Active: Bold (dir=ltr)</output>
      </div>
    `),
    section(t.trapTitle, `
      <div style="inline-size:100%;max-inline-size:32rem;display:flex;flex-direction:column;gap:0.625rem">
        <p style="margin:0;font-size:0.875rem;color:var(--um-default-600,#52525b)">${t.trapHint}</p>
        <div>
          <button id="ih-trap-toggle" type="button" class="btn" data-variant="solid" data-color="primary" data-size="sm">${t.trapToggle}</button>
        </div>
        <div id="ih-trap-area" style="padding:0.875rem;border-radius:10px;border:1px dashed var(--um-default-300,#d4d4d8);background:var(--um-content1,#ffffff);display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center">
          <input id="ih-trap-input" type="text" placeholder="Filter notes…" aria-label="Filter notes" style="min-block-size:2rem;padding-inline:0.5rem;border:1px solid var(--um-default-300,#d4d4d8);border-radius:8px;background:transparent;color:inherit" />
          <button id="ih-trap-save" type="button" class="btn" data-variant="flat" data-size="sm">Apply</button>
          <button id="ih-trap-release" type="button" class="btn" data-variant="bordered" data-size="sm">${t.trapRelease}</button>
        </div>
        <output id="ih-trap-status" aria-live="polite" style="font-size:0.875rem">Trap inactive</output>
      </div>
    `),
    section(t.lockTitle, `
      <div style="inline-size:100%;max-inline-size:32rem;display:flex;flex-direction:column;gap:0.625rem">
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
          <button id="ih-lock-a" type="button" class="btn" data-variant="solid" data-color="primary" data-size="sm">${t.lockBtn}</button>
          <button id="ih-lock-b" type="button" class="btn" data-variant="bordered" data-size="sm">${t.lockSecond}</button>
        </div>
        <output id="ih-lock-status" aria-live="polite" style="font-size:0.875rem">Active locks: 0</output>
      </div>
    `),
    section(t.viewportTitle, `
      <div style="inline-size:100%;max-inline-size:32rem;display:flex;flex-direction:column;gap:0.5rem">
        <div style="padding:0.75rem;border-radius:10px;border:1px solid var(--um-default-300,#d4d4d8);background:var(--um-content1,#ffffff);font-size:0.875rem">
          <output id="ih-viewport-status">Measuring viewport…</output>
        </div>
      </div>
    `),
    section(t.longPressTitle, `
      <div style="inline-size:100%;max-inline-size:32rem;display:flex;flex-direction:column;gap:0.625rem">
        <div>
          <button id="ih-longpress-btn" type="button" class="btn" data-variant="flat" data-color="warning" data-size="sm">${t.longPressBtn}</button>
        </div>
        <output id="ih-longpress-status" aria-live="polite" style="font-size:0.875rem">Long presses: 0</output>
      </div>
    `),
    section(t.swipeTitle, `
      <div style="inline-size:100%;max-inline-size:32rem;display:flex;flex-direction:column;gap:0.625rem">
        <div id="ih-swipe-card" style="padding:1.25rem;border-radius:12px;border:1px dashed var(--um-primary,#006fee);background:var(--um-content1,#ffffff);user-select:none;touch-action:pan-y">
          ${t.swipeHint}
        </div>
        <output id="ih-swipe-status" aria-live="polite" style="font-size:0.875rem">Last swipe: none</output>
      </div>
    `),
    section(t.dragTitle, `
      <div style="inline-size:100%;max-inline-size:32rem;display:flex;flex-direction:column;gap:0.625rem">
        <div style="display:flex;gap:0.75rem;align-items:center;flex-wrap:wrap">
          <button id="ih-drag-card" type="button" class="btn" data-variant="bordered" data-size="md" style="touch-action:none">${t.dragBtn}</button>
          <button id="ih-drag-reset" type="button" class="btn" data-variant="flat" data-size="sm">${t.dragReset}</button>
        </div>
        <output id="ih-drag-status" aria-live="polite" style="font-size:0.875rem">Offset: 0, 0 px</output>
      </div>
    `),
    section(t.dropTitle, `
      <div style="inline-size:100%;max-inline-size:32rem;display:flex;flex-direction:column;gap:0.625rem">
        <p style="margin:0;font-size:0.875rem;color:var(--um-default-600,#52525b)">${t.dropHint}</p>
        <output id="ih-drop-status" aria-live="polite" style="font-size:0.875rem">No files dropped or images pasted yet.</output>
        <div id="ih-paste-preview" style="display:flex;gap:0.5rem;flex-wrap:wrap"></div>
      </div>
    `),
    section(t.presenceTitle, `
      <div style="inline-size:100%;max-inline-size:32rem;display:flex;flex-direction:column;gap:0.625rem">
        <div>
          <button id="ih-presence-toggle" type="button" class="btn" data-variant="solid" data-color="primary" data-size="sm">${t.presenceToggle}</button>
        </div>
        <div id="ih-presence-slot" style="min-block-size:3.5rem"></div>
        <output id="ih-presence-status" aria-live="polite" style="font-size:0.875rem">Presence: closed (unmounted)</output>
      </div>
    `),
  )

  // 1. RowSelection (625)
  const rowAll = c.querySelector<HTMLInputElement>('#ih-row-all')!
  const rowFilterBtn = c.querySelector<HTMLButtonElement>('#ih-row-filter')!
  const rowClearBtn = c.querySelector<HTMLButtonElement>('#ih-row-clear')!
  const rowList = c.querySelector<HTMLElement>('#ih-row-list')!
  const rowStatus = c.querySelector<HTMLOutputElement>('#ih-row-status')!
  let filtered = false
  const visibleRows = () => (filtered ? ALL_ROWS.filter(r => r.id !== 'lab-1') : ALL_ROWS)
  const rowSelection = new RowSelection<string>({
    keys: ALL_ROWS.map(r => r.id),
    disabledKeys: ALL_ROWS.filter(r => r.disabled).map(r => r.id),
  })
  const renderRows = () => {
    const rows = visibleRows()
    rowSelection.sync({
      keys: rows.map(r => r.id),
      disabledKeys: rows.filter(r => r.disabled).map(r => r.id),
    })
    const snap = rowSelection.snapshot
    rowAll.checked = snap.isAllSelected
    rowAll.indeterminate = snap.isIndeterminate
    rowList.replaceChildren(...rows.map(row => {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.disabled = Boolean(row.disabled)
      const selected = snap.selectedSet.has(row.id)
      btn.setAttribute('aria-pressed', String(selected))
      btn.style.cssText = `display:flex;justify-content:space-between;align-items:center;min-block-size:2.25rem;padding-inline:0.75rem;border-radius:8px;border:1px solid ${selected ? 'var(--um-primary,#006fee)' : 'var(--um-default-300,#d4d4d8)'};background:${selected ? 'color-mix(in srgb, var(--um-primary,#006fee) 12%, transparent)' : 'var(--um-content1,#ffffff)'};color:inherit;text-align:start;cursor:${row.disabled ? 'not-allowed' : 'pointer'}`
      btn.textContent = `${selected ? '✓ ' : ''}${row.title}`
      btn.addEventListener('click', event => {
        rowSelection.toggle(row.id, { shiftKey: event.shiftKey })
        renderRows()
      })
      return btn
    }))
    rowStatus.textContent = `Selected (${snap.selectAllState}): ${snap.selectedKeys.join(', ') || 'none'}`
  }
  const onRowAllChange = () => { rowSelection.toggleAll(); renderRows() }
  const onRowFilter = () => { filtered = !filtered; renderRows() }
  const onRowClear = () => { rowSelection.clear(); renderRows() }
  rowAll.addEventListener('change', onRowAllChange)
  rowFilterBtn.addEventListener('click', onRowFilter)
  rowClearBtn.addEventListener('click', onRowClear)
  cleanups.push(() => {
    rowAll.removeEventListener('change', onRowAllChange)
    rowFilterBtn.removeEventListener('click', onRowFilter)
    rowClearBtn.removeEventListener('click', onRowClear)
  })
  renderRows()

  // 2. observeRovingFocus (626)
  const rovingGroup = c.querySelector<HTMLElement>('#ih-roving-group')!
  const rovingRtlBtn = c.querySelector<HTMLButtonElement>('#ih-roving-rtl')!
  const rovingStatus = c.querySelector<HTMLOutputElement>('#ih-roving-status')!
  let rovingRtl = false
  cleanups.push(observeRovingFocus(rovingGroup, {
    orientation: 'both',
    onActiveChange: el => {
      rovingStatus.textContent = `Active: ${el.textContent} (dir=${rovingRtl ? 'rtl' : 'ltr'})`
    },
  }))
  const onRovingRtl = () => {
    rovingRtl = !rovingRtl
    rovingGroup.dir = rovingRtl ? 'rtl' : 'ltr'
    rovingStatus.textContent = `Direction: ${rovingRtl ? 'rtl' : 'ltr'}`
  }
  rovingRtlBtn.addEventListener('click', onRovingRtl)
  cleanups.push(() => rovingRtlBtn.removeEventListener('click', onRovingRtl))

  // 3. trapFocus (627)
  const trapToggle = c.querySelector<HTMLButtonElement>('#ih-trap-toggle')!
  const trapArea = c.querySelector<HTMLElement>('#ih-trap-area')!
  const trapReleaseBtn = c.querySelector<HTMLButtonElement>('#ih-trap-release')!
  const trapStatus = c.querySelector<HTMLOutputElement>('#ih-trap-status')!
  let releaseTrap: (() => void) | undefined
  const setTrap = (active: boolean) => {
    releaseTrap?.()
    releaseTrap = undefined
    if (active) {
      releaseTrap = trapFocus(trapArea, { onEscape: () => setTrap(false) })
      trapArea.style.borderColor = 'var(--um-primary, #006fee)'
      trapStatus.textContent = 'Trap active — press Tab or Escape'
    } else {
      trapArea.style.borderColor = 'var(--um-default-300, #d4d4d8)'
      trapStatus.textContent = 'Trap inactive (focus restored)'
    }
  }
  const onTrapToggle = () => setTrap(!releaseTrap)
  const onTrapRelease = () => setTrap(false)
  trapToggle.addEventListener('click', onTrapToggle)
  trapReleaseBtn.addEventListener('click', onTrapRelease)
  cleanups.push(() => {
    trapToggle.removeEventListener('click', onTrapToggle)
    trapReleaseBtn.removeEventListener('click', onTrapRelease)
    releaseTrap?.()
  })

  // 4. lockScroll (631)
  const lockBtnA = c.querySelector<HTMLButtonElement>('#ih-lock-a')!
  const lockBtnB = c.querySelector<HTMLButtonElement>('#ih-lock-b')!
  const lockStatus = c.querySelector<HTMLOutputElement>('#ih-lock-status')!
  let unlockA: (() => void) | undefined
  let unlockB: (() => void) | undefined
  const renderLock = () => {
    const count = Number(Boolean(unlockA)) + Number(Boolean(unlockB))
    lockBtnA.textContent = unlockA ? t.lockUnlock : t.lockBtn
    lockBtnB.textContent = unlockB ? t.lockReleaseSecond : t.lockSecond
    lockStatus.textContent = `Active locks: ${count} (${count > 0 ? 'locked' : 'unlocked'})`
  }
  const onLockA = () => {
    if (unlockA) { unlockA(); unlockA = undefined } else { unlockA = lockScroll() }
    renderLock()
  }
  const onLockB = () => {
    if (unlockB) { unlockB(); unlockB = undefined } else { unlockB = lockScroll() }
    renderLock()
  }
  lockBtnA.addEventListener('click', onLockA)
  lockBtnB.addEventListener('click', onLockB)
  cleanups.push(() => {
    lockBtnA.removeEventListener('click', onLockA)
    lockBtnB.removeEventListener('click', onLockB)
    unlockA?.()
    unlockB?.()
  })

  // 5. observeVisualViewport (632)
  const viewportStatus = c.querySelector<HTMLOutputElement>('#ih-viewport-status')!
  cleanups.push(observeVisualViewport(vp => {
    viewportStatus.textContent = `${Math.round(vp.width)} × ${Math.round(vp.height)} px · scale ${vp.scale.toFixed(2)} · keyboard ${vp.keyboardOpen ? `open (${vp.keyboardInset}px)` : 'closed'}`
  }))

  // 6. observeLongPress (633)
  const lpBtn = c.querySelector<HTMLButtonElement>('#ih-longpress-btn')!
  const lpStatus = c.querySelector<HTMLOutputElement>('#ih-longpress-status')!
  let lpCount = 0
  cleanups.push(observeLongPress(lpBtn, {
    delay: 500,
    onPressingChange: pressing => {
      lpBtn.style.outline = pressing ? '2px solid var(--um-warning, #f5a524)' : ''
    },
    onLongPress: detail => {
      lpCount++
      lpStatus.textContent = `Long presses: ${lpCount} (via ${detail.source})`
    },
    onCancel: detail => {
      lpStatus.textContent = `Cancelled (${detail.reason}) — total: ${lpCount}`
    },
  }))

  // 7. observeSwipe (634)
  const swipeCard = c.querySelector<HTMLElement>('#ih-swipe-card')!
  const swipeStatus = c.querySelector<HTMLOutputElement>('#ih-swipe-status')!
  cleanups.push(observeSwipe(swipeCard, {
    axis: 'horizontal',
    threshold: 40,
    onSwipe: detail => {
      swipeStatus.textContent = `Last swipe: ${detail.direction} (${Math.round(detail.distance)} px)`
    },
  }))

  // 8. observeDrag (635)
  const dragCard = c.querySelector<HTMLButtonElement>('#ih-drag-card')!
  const dragResetBtn = c.querySelector<HTMLButtonElement>('#ih-drag-reset')!
  const dragStatus = c.querySelector<HTMLOutputElement>('#ih-drag-status')!
  let committed = { x: 0, y: 0 }
  const paintDrag = (x: number, y: number, label = '') => {
    dragCard.style.translate = `${x}px ${y}px`
    dragStatus.textContent = `Offset: ${Math.round(x)}, ${Math.round(y)} px${label ? ` (${label})` : ''}`
  }
  cleanups.push(observeDrag(dragCard, {
    label: 'Demo card',
    keyboardStep: 16,
    onMove: state => paintDrag(committed.x + state.delta.x, committed.y + state.delta.y, state.mode ?? ''),
    onEnd: state => {
      committed = { x: committed.x + state.delta.x, y: committed.y + state.delta.y }
      paintDrag(committed.x, committed.y, 'dropped')
    },
    onCancel: () => paintDrag(committed.x, committed.y, 'cancelled'),
  }))
  const onDragReset = () => {
    committed = { x: 0, y: 0 }
    paintDrag(0, 0)
  }
  dragResetBtn.addEventListener('click', onDragReset)
  cleanups.push(() => dragResetBtn.removeEventListener('click', onDragReset))

  // 9 & 10. observePageDrop (636) & observePasteImage (637)
  const dropStatus = c.querySelector<HTMLOutputElement>('#ih-drop-status')!
  const pastePreview = c.querySelector<HTMLElement>('#ih-paste-preview')!
  const objectUrls: string[] = []
  const dropOverlay = document.createElement('div')
  dropOverlay.hidden = true
  dropOverlay.setAttribute('role', 'status')
  dropOverlay.setAttribute('aria-live', 'polite')
  dropOverlay.style.cssText = 'position:fixed;inset:1rem;z-index:9999;display:flex;align-items:center;justify-content:center;border-radius:16px;border:2px dashed var(--um-primary,#006fee);background:color-mix(in srgb, var(--um-background,#ffffff) 88%, transparent);font-weight:600;pointer-events:none'
  dropOverlay.textContent = t.dropOverlay
  document.body.append(dropOverlay)

  const showFiles = (source: string, files: File[]) => {
    dropStatus.textContent = `${source}: ${files.map(f => f.name || f.type).join(', ')}`
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue
      const url = URL.createObjectURL(file)
      objectUrls.push(url)
      const img = document.createElement('img')
      img.src = url
      img.alt = file.name || 'Pasted image'
      img.style.cssText = 'inline-size:4.5rem;block-size:4.5rem;object-fit:cover;border-radius:8px;border:1px solid var(--um-default-300,#d4d4d8)'
      pastePreview.append(img)
    }
  }
  cleanups.push(observePageDrop({
    accept: 'image/*,.pdf',
    onDraggingChange: dragging => {
      dropOverlay.hidden = !dragging
    },
    onDrop: files => showFiles('Dropped', files),
    onReject: rejected => {
      dropStatus.textContent = `Rejected: ${rejected.map(r => `${r.file.name} (${r.reason})`).join(', ')}`
    },
  }))
  cleanups.push(observePasteImage({
    onPaste: files => showFiles('Pasted image', files),
    onReject: rejected => {
      dropStatus.textContent = `Rejected paste: ${rejected.map(r => r.reason).join(', ')}`
    },
  }))
  cleanups.push(() => {
    dropOverlay.remove()
    for (const url of objectUrls) URL.revokeObjectURL(url)
  })

  // 11. PresenceController (649)
  const presenceBtn = c.querySelector<HTMLButtonElement>('#ih-presence-toggle')!
  const presenceSlot = c.querySelector<HTMLElement>('#ih-presence-slot')!
  const presenceStatus = c.querySelector<HTMLOutputElement>('#ih-presence-status')!
  let presenceOpen = false
  let noticeEl: HTMLDivElement | null = null
  const presence = new PresenceController({
    open: false,
    onChange: snap => {
      presenceStatus.textContent = `Presence: ${snap.state} (${snap.present ? 'mounted' : 'unmounted'})`
      if (snap.present && !noticeEl) {
        noticeEl = document.createElement('div')
        noticeEl.style.cssText = 'padding:0.75rem 1rem;border-radius:10px;border:1px solid var(--um-primary,#006fee);background:var(--um-content1,#ffffff);font-size:0.875rem'
        noticeEl.textContent = t.presenceNotice
        presenceSlot.replaceChildren(noticeEl)
        presence.setElement(noticeEl)
      }
      if (noticeEl) {
        noticeEl.dataset.state = snap.state
        noticeEl.style.animation = snap.state === 'closing'
          ? 'var(--um-animation-appearance-out, um-appearance-out 180ms ease-in both)'
          : 'var(--um-animation-appearance-in, um-appearance-in 200ms ease-out both)'
      }
      if (!snap.present && noticeEl) {
        noticeEl.remove()
        noticeEl = null
        presence.setElement(null)
      }
    },
  })
  const onPresenceToggle = () => {
    presenceOpen = !presenceOpen
    presence.setOpen(presenceOpen)
  }
  presenceBtn.addEventListener('click', onPresenceToggle)
  cleanups.push(() => {
    presenceBtn.removeEventListener('click', onPresenceToggle)
    presence.dispose()
  })

  return () => {
    for (const cleanup of cleanups) cleanup()
  }
}
