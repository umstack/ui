import { moveKanbanCard, type KanbanMoveEvent, type UmKanban } from '@umstack/web'
import { getContentLocale } from './i18n'
import { saveTaskMove, taskColumns, taskLabels, taskTexts } from './kanban-example-data'
import { section, showcase } from './showcase'

const boardStyle = 'display:block;inline-size:100%;min-inline-size:0'

export function kanbanPreview(c: HTMLElement) {
  const text = (en: string, uk: string) => getContentLocale() === 'uk' ? uk : en
  const { name, hint, saving, saved, refused } = taskTexts()
  c.innerHTML = showcase(
    section(text('Course board with limits', 'Дошка курсу з лімітами'), `<um-kanban id="kanban-board" label="${name}" style="${boardStyle}"></um-kanban>
      <output id="kanban-status" aria-live="off">${text('Drag a card, press Space on its handle, or open its menu.', 'Перетягніть картку, натисніть Пробіл на її ручці або відкрийте її меню.')}</output>`),
    section(text('The owner can refuse a move', 'Власник даних може відхилити переміщення'), `<um-kanban id="kanban-server" label="${text('Board checked by the server', 'Дошка з перевіркою на сервері')}" style="${boardStyle}"></um-kanban>
      <output id="kanban-server-status">${hint}</output>`),
    section(text('Custom cards in a column that scrolls', 'Власні картки в колонці з прокручуванням'), `<um-kanban id="kanban-custom" label="${text('Board with links', 'Дошка з посиланнями')}" style="${boardStyle};--kanban-list-max-size:14rem"></um-kanban>`),
    section(text('Read-only', 'Лише для читання'), `<um-kanban id="kanban-read-only" read-only label="${text('Read-only board', 'Дошка лише для читання')}" style="${boardStyle}"></um-kanban>`),
    section(text('Right to left', 'Справа наліво'), `<div dir="rtl" style="inline-size:100%;min-inline-size:0"><um-kanban id="kanban-rtl" label="${text('Right-to-left board', 'Дошка справа наліво')}" style="${boardStyle}"></um-kanban></div>`),
    section('Remix', '<div id="remix-kanban-demo" style="inline-size:100%;min-inline-size:0"></div>'),
  )

  for (const board of c.querySelectorAll<UmKanban>('um-kanban')) {
    board.labels = taskLabels()
    board.columns = taskColumns()
    if (board.id === 'kanban-server') continue
    board.addEventListener('um-move', event => {
      board.columns = moveKanbanCard(board.columns, (event as CustomEvent<KanbanMoveEvent>).detail)
    })
  }

  const status = c.querySelector<HTMLOutputElement>('#kanban-status')!
  c.querySelector('#kanban-board')!.addEventListener('um-move', event => {
    const { card, from, to, index } = (event as CustomEvent<KanbanMoveEvent>).detail
    status.textContent = `um-move: ${card}, ${from} → ${to}, index ${index}`
  })

  const server = c.querySelector<UmKanban>('#kanban-server')!
  const serverStatus = c.querySelector<HTMLOutputElement>('#kanban-server-status')!
  server.addEventListener('um-move', event => {
    const move = (event as CustomEvent<KanbanMoveEvent>).detail
    serverStatus.textContent = saving
    move.waitUntil(saveTaskMove(move).then(accepted => {
      if (accepted) server.columns = moveKanbanCard(server.columns, move)
      serverStatus.textContent = accepted ? saved : refused
    }))
  })

  c.querySelector<UmKanban>('#kanban-custom')!.renderCard = card => {
    const content = document.createElement('div')
    const link = Object.assign(document.createElement('um-link'), { textContent: card.label })
    link.setAttribute('href', '#kanban')
    const chip = Object.assign(document.createElement('um-chip'), { textContent: card.description ?? '' })
    chip.setAttribute('size', 'sm')
    chip.setAttribute('variant', 'flat')
    content.style.cssText = 'display:grid;gap:0.5rem;justify-items:start'
    content.append(link, chip)
    return content
  }

  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-kanban').then(({ mountRemixKanban }) => {
    if (!disposed) dispose = mountRemixKanban(c.querySelector('#remix-kanban-demo')!)
  })
  return () => { disposed = true; dispose?.() }
}
