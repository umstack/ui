import {
  PresenceController,
  RowSelection,
  isScrollLocked,
  lockScroll,
  observeDrag,
  observeLongPress,
  observePageDrop,
  observePasteImage,
  observeRovingFocus,
  observeSwipe,
  observeVisualViewport,
  selectUploadFiles,
  trapFocus,
} from '@umstack/core'
import type { SwipeDetail } from '@umstack/core'
import { interactionHooksCopy, type InteractionHooksCopy } from './interaction-hooks-copy'
import { section, showcase } from './showcase'

type RowId = keyof InteractionHooksCopy['rows']['items']

const ROWS: { id: RowId; lab?: boolean; disabled?: boolean }[] = [
  { id: 'syllabus' },
  { id: 'lab-1', lab: true },
  { id: 'archived', disabled: true },
  { id: 'lab-2', lab: true },
  { id: 'exam' },
]
const ACCEPTED_FILES = 'image/*,.pdf'

const column = (content: string) =>
  `<div style="inline-size:100%;max-inline-size:32rem;display:flex;flex-direction:column;gap:0.625rem">${content}</div>`
const hint = (text: string) => `<p style="margin:0;font-size:0.875rem;color:var(--um-default-600,#52525b)">${text}</p>`
const row = (content: string) => `<div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center">${content}</div>`
const button = (id: string, text: string, variant = 'bordered', extra = '') =>
  `<button id="${id}" type="button" class="btn" data-variant="${variant}" data-size="sm" ${extra}>${text}</button>`
const status = (id: string, text: string, live = true) =>
  `<output id="${id}" ${live ? 'aria-live="polite"' : 'aria-live="off"'} style="font-size:0.875rem">${text}</output>`
const panelStyle = 'border:1px solid var(--um-default-300,#d4d4d8);border-radius:10px;background:var(--um-content1,#ffffff)'

export function interactionHooksPreview(c: HTMLElement): () => void {
  const t = interactionHooksCopy()
  const events = new AbortController()
  const { signal } = events
  const cleanups: (() => void)[] = [() => events.abort()]
  const get = <T extends HTMLElement>(id: string) => c.querySelector<T>(`#${id}`)!
  const onClick = (id: string, listener: () => void) => get(id).addEventListener('click', listener, { signal })

  c.innerHTML = showcase(
    section(t.rows.title, column(`
      ${hint(t.rows.hint)}
      ${row(`
        <label style="display:inline-flex;align-items:center;gap:0.375rem;min-block-size:2rem;cursor:pointer">
          <input id="ih-row-all" type="checkbox" />
          <span>${t.selectAll}</span>
        </label>
        ${button('ih-row-filter', t.rows.hideLabs)}
        ${button('ih-row-clear', t.rows.clear, 'flat')}
      `)}
      <div id="ih-row-list" role="group" aria-label="${t.rows.label}" style="display:flex;flex-direction:column;gap:0.25rem"></div>
      ${status('ih-row-status', '')}
    `)),
    section(t.roving.title, column(`
      ${hint(t.roving.hint)}
      ${row(`
        <div id="ih-roving-group" role="toolbar" aria-label="${t.toolbar}" style="display:flex;gap:0.375rem;flex-wrap:wrap;padding:0.5rem;${panelStyle}">
          <button type="button" class="btn" data-variant="flat" data-size="sm">${t.bold}</button>
          <button type="button" class="btn" data-variant="flat" data-size="sm" disabled>${t.italic}</button>
          <button type="button" class="btn" data-variant="flat" data-size="sm">${t.underline}</button>
          <button type="button" class="btn" data-variant="flat" data-size="sm">${t.code}</button>
        </div>
        ${button('ih-roving-rtl', t.roving.direction)}
      `)}
      ${status('ih-roving-status', t.roving.status(t.bold, 'ltr'), false)}
    `)),
    section(t.trap.title, column(`
      ${hint(t.trap.hint)}
      <div>${button('ih-trap-toggle', t.trap.open, 'solid', 'data-color="primary"')}</div>
      <div id="ih-trap-area" role="group" aria-label="${t.trap.filter}" style="padding:0.875rem;display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;${panelStyle}">
        <input id="ih-trap-input" type="text" placeholder="${t.trap.filter}" aria-label="${t.trap.filter}" style="min-block-size:2rem;padding-inline:0.5rem;border:1px solid var(--um-default-300,#d4d4d8);border-radius:8px;background:transparent;color:inherit" />
        ${button('ih-trap-save', t.trap.apply, 'flat')}
        ${button('ih-trap-release', t.trap.release)}
      </div>
      ${status('ih-trap-status', t.trap.inactive)}
    `)),
    section(t.lock.title, column(`
      ${row(button('ih-lock-a', t.lockOn, 'solid', 'data-color="primary"') + button('ih-lock-b', t.lock.second))}
      ${status('ih-lock-status', t.lock.status(0))}
    `)),
    section(t.visualViewport.title, column(`
      <div style="padding:0.75rem;font-size:0.875rem;${panelStyle}">${status('ih-viewport-status', t.visualViewport.measuring, false)}</div>
    `)),
    section(t.press.title, column(`
      ${hint(t.press.hint)}
      <div>${button('ih-longpress-btn', t.press.button, 'flat', 'data-color="warning"')}</div>
      ${status('ih-longpress-status', t.press.status(0))}
    `)),
    section(t.swipeCard.title, column(`
      <div id="ih-swipe-card" style="padding:1.25rem;border-radius:12px;border:1px dashed var(--um-primary,#006fee);background:var(--um-content1,#ffffff);user-select:none">
        ${t.swipeCard.hint}
      </div>
      ${row((['left', 'right'] as const).map(direction => button(`ih-swipe-${direction}`, t.swipeCard.button(t.directions[direction]), 'flat')).join(''))}
      ${status('ih-swipe-status', t.swipeCard.none)}
    `)),
    section(t.drag.title, column(`
      ${hint(t.drag.hint)}
      ${row(button('ih-drag-card', t.drag.button) + button('ih-drag-reset', t.drag.reset, 'flat'))}
      ${row((['left', 'right', 'up', 'down'] as const).map(direction => button(`ih-drag-${direction}`, t.drag.move(t.directions[direction]), 'flat')).join(''))}
      ${status('ih-drag-status', t.drag.status({ x: 0, y: 0 }), false)}
    `)),
    section(t.files.title, column(`
      ${hint(t.files.hint)}
      <div>
        ${button('ih-file-choose', t.files.choose)}
        <input id="ih-file-input" type="file" multiple accept="${ACCEPTED_FILES}" hidden />
      </div>
      ${status('ih-drop-status', t.files.empty)}
      <div id="ih-paste-preview" style="display:flex;gap:0.5rem;flex-wrap:wrap"></div>
    `)),
    section(t.presence.title, column(`
      <div>${button('ih-presence-toggle', t.noticeShow, 'solid', 'data-color="primary"')}</div>
      <div id="ih-presence-slot" style="min-block-size:3.5rem"></div>
      ${status('ih-presence-status', t.presence.states.closed)}
    `)),
    section('Remix', column('<div id="ih-remix"></div>')),
  )

  // Row selection. The row buttons stay in place, so a click or Space keeps keyboard focus.
  const rowAll = get<HTMLInputElement>('ih-row-all')
  const rowFilter = get('ih-row-filter')
  let labsHidden = false
  const visibleRows = () => ROWS.filter(({ lab }) => !(lab && labsHidden))
  const rowOptions = () => ({
    keys: visibleRows().map(({ id }) => id),
    disabledKeys: ROWS.filter(({ disabled }) => disabled).map(({ id }) => id),
  })
  const rowSelection = new RowSelection<RowId>(rowOptions())
  const rowButtons = ROWS.map(({ id, disabled }) => {
    const element = document.createElement('button')
    element.type = 'button'
    element.disabled = Boolean(disabled)
    element.style.cssText = 'min-block-size:2.25rem;padding-inline:0.75rem;border-radius:8px;border:1px solid;color:inherit;text-align:start'
    element.addEventListener('click', event => rowSelection.toggle(id, { shiftKey: event.shiftKey }), { signal })
    get('ih-row-list').append(element)
    return { id, element }
  })
  const renderRows = () => {
    const { selectedKeys, selectedSet, isAllSelected, isIndeterminate } = rowSelection.snapshot
    const visible = visibleRows()
    rowAll.checked = isAllSelected
    rowAll.indeterminate = isIndeterminate
    rowFilter.textContent = labsHidden ? t.rows.showLabs : t.rows.hideLabs
    for (const { id, element } of rowButtons) {
      const selected = selectedSet.has(id)
      element.hidden = !visible.some(item => item.id === id)
      element.setAttribute('aria-pressed', String(selected))
      element.textContent = `${selected ? '✓ ' : ''}${t.rows.items[id]}`
      element.style.borderColor = selected ? 'var(--um-primary,#006fee)' : 'var(--um-default-300,#d4d4d8)'
      element.style.background = selected ? 'color-mix(in srgb, var(--um-primary,#006fee) 12%, transparent)' : 'var(--um-content1,#ffffff)'
      element.style.cursor = element.disabled ? 'not-allowed' : 'pointer'
      element.style.opacity = element.disabled ? '0.6' : ''
    }
    get('ih-row-status').textContent = t.rows.status(
      selectedKeys.length,
      visible.filter(({ disabled }) => !disabled).length,
      selectedKeys.map(id => t.rows.items[id]).join(', '),
    )
  }
  cleanups.push(rowSelection.subscribe(renderRows))
  rowAll.addEventListener('change', () => rowSelection.toggleAll(), { signal })
  onClick('ih-row-clear', () => rowSelection.clear())
  onClick('ih-row-filter', () => {
    labsHidden = !labsHidden
    rowSelection.sync(rowOptions())
    renderRows()
  })
  renderRows()

  // Roving focus
  const rovingGroup = get('ih-roving-group')
  let tabStop: string = t.bold
  const renderRoving = () => { get('ih-roving-status').textContent = t.roving.status(tabStop, rovingGroup.dir || 'ltr') }
  cleanups.push(observeRovingFocus(rovingGroup, {
    orientation: 'horizontal',
    onActiveChange: item => {
      tabStop = item.textContent ?? ''
      renderRoving()
    },
  }))
  onClick('ih-roving-rtl', () => {
    rovingGroup.dir = rovingGroup.dir === 'rtl' ? 'ltr' : 'rtl'
    renderRoving()
  })

  // Focus trap
  const trapArea = get('ih-trap-area')
  let releaseTrap: (() => void) | undefined
  const leaveTrap = () => {
    releaseTrap?.()
    releaseTrap = undefined
    trapArea.style.borderColor = 'var(--um-default-300,#d4d4d8)'
    get('ih-trap-status').textContent = t.trap.inactive
  }
  onClick('ih-trap-toggle', () => {
    if (releaseTrap) return leaveTrap()
    releaseTrap = trapFocus(trapArea, { onEscape: leaveTrap })
    trapArea.style.borderColor = 'var(--um-primary,#006fee)'
    get('ih-trap-status').textContent = t.trap.active
  })
  onClick('ih-trap-save', leaveTrap)
  onClick('ih-trap-release', leaveTrap)
  cleanups.push(() => releaseTrap?.())

  // Scroll lock: two independent owners
  const locks = [
    { id: 'ih-lock-a', on: t.lockOn, off: t.lockOff, unlock: undefined as (() => void) | undefined },
    { id: 'ih-lock-b', on: t.lock.second, off: t.lock.releaseSecond, unlock: undefined as (() => void) | undefined },
  ]
  for (const lock of locks) {
    onClick(lock.id, () => {
      lock.unlock?.()
      lock.unlock = lock.unlock ? undefined : lockScroll()
      get(lock.id).textContent = lock.unlock ? lock.off : lock.on
      get('ih-lock-status').textContent = t.lock.status(isScrollLocked() ? locks.filter(({ unlock }) => unlock).length : 0)
    })
    cleanups.push(() => lock.unlock?.())
  }

  // Visual viewport
  cleanups.push(observeVisualViewport(({ width, height, scale, keyboardOpen, keyboardInset }) => {
    get('ih-viewport-status').textContent = t.visualViewport.status(width, height, scale, keyboardOpen ? keyboardInset : 0)
  }))

  // Long press
  const pressButton = get('ih-longpress-btn')
  let presses = 0
  cleanups.push(observeLongPress(pressButton, {
    onPressingChange: pressing => { pressButton.style.outline = pressing ? '2px solid var(--um-warning,#f5a524)' : '' },
    onLongPress: () => { get('ih-longpress-status').textContent = t.press.status(++presses) },
    onCancel: () => { get('ih-longpress-status').textContent = t.press.cancelled(presses) },
  }))

  // Swipe
  const swiped = ({ direction, distance }: Pick<SwipeDetail, 'direction' | 'distance'>) => {
    get('ih-swipe-status').textContent = t.swipeCard.status(t.directions[direction], distance)
  }
  cleanups.push(observeSwipe(get('ih-swipe-card'), { axis: 'horizontal', threshold: 40, onSwipe: swiped }))
  for (const direction of ['left', 'right'] as const) onClick(`ih-swipe-${direction}`, () => swiped({ direction, distance: 40 }))

  // Drag
  const dragCard = get('ih-drag-card')
  let place = { x: 0, y: 0 }
  const paintCard = (x: number, y: number) => {
    dragCard.style.translate = `${x}px ${y}px`
    get('ih-drag-status').textContent = t.drag.status({ x, y })
  }
  cleanups.push(observeDrag(dragCard, {
    label: t.drag.button,
    labels: t.dragLabels,
    onMove: ({ delta }) => paintCard(place.x + delta.x, place.y + delta.y),
    onEnd: ({ delta }) => { place = { x: place.x + delta.x, y: place.y + delta.y } },
    onCancel: () => paintCard(place.x, place.y),
  }))
  const steps = { left: [-16, 0], right: [16, 0], up: [0, -16], down: [0, 16] } as const
  for (const direction of ['left', 'right', 'up', 'down'] as const) {
    onClick(`ih-drag-${direction}`, () => {
      const [x, y] = steps[direction]
      place = { x: place.x + x, y: place.y + y }
      paintCard(place.x, place.y)
    })
  }
  onClick('ih-drag-reset', () => {
    place = { x: 0, y: 0 }
    paintCard(0, 0)
  })

  // Files: dropped, pasted, or chosen with the button for people who do not drag
  const fileInput = get<HTMLInputElement>('ih-file-input')
  const objectUrls: string[] = []
  const overlay = document.createElement('div')
  overlay.hidden = true
  overlay.style.cssText = 'position:fixed;inset:1rem;z-index:9999;display:grid;place-items:center;border-radius:16px;border:2px dashed var(--um-primary,#006fee);background:color-mix(in srgb, var(--um-background,#ffffff) 88%, transparent);font-weight:600;pointer-events:none'
  overlay.textContent = t.files.overlay
  document.body.append(overlay)
  const showFiles = (message: string, files: File[]) => {
    get('ih-drop-status').textContent = message
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue
      const image = document.createElement('img')
      image.src = URL.createObjectURL(file)
      objectUrls.push(image.src)
      image.alt = file.name || t.files.image
      image.style.cssText = 'inline-size:4.5rem;block-size:4.5rem;object-fit:cover;border-radius:8px;border:1px solid var(--um-default-300,#d4d4d8)'
      get('ih-paste-preview').append(image)
    }
  }
  const onReject = (rejected: { file: File }[]) => {
    get('ih-drop-status').textContent = t.files.rejected(rejected.map(({ file }) => file.name || file.type).join(', '))
  }
  cleanups.push(observePageDrop({
    accept: ACCEPTED_FILES,
    onDraggingChange: dragging => { overlay.hidden = !dragging },
    onDrop: files => showFiles(t.filesDropped(files), files),
    onReject,
  }))
  cleanups.push(observePasteImage({ onPaste: files => showFiles(t.filesPasted(files), files), onReject }))
  onClick('ih-file-choose', () => fileInput.click())
  fileInput.addEventListener('change', () => {
    const { files, rejected } = selectUploadFiles([], [...fileInput.files ?? []], { accept: ACCEPTED_FILES, multiple: true })
    fileInput.value = ''
    if (files.length) showFiles(t.filesDropped(files), files)
    if (rejected.length) onReject(rejected)
  }, { signal })
  cleanups.push(() => {
    overlay.remove()
    for (const url of objectUrls) URL.revokeObjectURL(url)
  })

  // Presence
  const notice = document.createElement('div')
  notice.textContent = t.presence.notice
  let noticeOpen = false
  const presence = new PresenceController({
    open: noticeOpen,
    onChange: ({ present, state }) => {
      get('ih-presence-status').textContent = t.presence.states[state]
      notice.dataset.state = state
      notice.style.cssText = `padding:0.75rem 1rem;font-size:0.875rem;${panelStyle};animation:${state === 'closing' ? 'um-appearance-out 180ms ease-in both' : 'var(--um-animation-appearance-in)'}`
      if (present) get('ih-presence-slot').append(notice)
      else notice.remove()
    },
  })
  presence.setElement(notice)
  onClick('ih-presence-toggle', () => {
    noticeOpen = !noticeOpen
    get('ih-presence-toggle').textContent = noticeOpen ? t.noticeHide : t.noticeShow
    presence.setOpen(noticeOpen)
  })
  cleanups.push(() => presence.dispose())

  // Remix
  let disposed = false
  void import('./remix-interaction-hooks').then(({ mountRemixInteractionHooks }) => {
    if (!disposed) cleanups.push(mountRemixInteractionHooks(get('ih-remix')))
  })

  return () => {
    disposed = true
    for (const cleanup of cleanups) cleanup()
  }
}
