import { Announcer } from './announcer.js'
import { CollectionTypeahead } from './collection.js'
import { inlineArrowStep, isRtl } from './direction.js'
import type { I18nContextValue } from './i18n/context.js'

export interface KanbanCard {
  /** Stable identity, unique on the whole board. Later duplicates are ignored. */
  value: string
  label: string
  description?: string
  /** The card stays where it is. Its controls remain focusable and say so. */
  disabled?: boolean
}

export interface KanbanColumn {
  /** Stable identity, unique on the board. Later duplicates are ignored. */
  value: string
  label: string
  cards: readonly KanbanCard[]
  /** The most cards the column accepts. The owner's data may exceed it; the column then only gives cards away. */
  limit?: number
}

export interface KanbanMove {
  card: string
  from: string
  to: string
  fromIndex: number
  /** Position in the target column, counted without the moved card. */
  index: number
}

export interface KanbanMoveEvent extends KanbanMove {
  /** Keep the card in its new place until the promise settles. Then `columns` decides where it is. Call it synchronously. */
  waitUntil: (promise: PromiseLike<unknown>) => void
}

/** Every string the board shows or announces. Override entries to localize it. */
export interface KanbanLabels {
  /** Describes the move button of each card. */
  instructions: string
  /** Name of the button that drags a card and lifts it with the keyboard. */
  move: (card: string) => string
  /** Name of the menu button, and of the menu. */
  moveTo: (card: string) => string
  moveUp: string
  moveDown: string
  toColumn: (column: string) => string
  /** Shown beside a menu item whose column accepts no more cards. */
  full: string
  empty: string
  count: (count: number, limit: number | undefined) => string
  lifted: (card: string, column: string, position: number, count: number) => string
  over: (column: string, position: number, count: number) => string
  columnFull: (column: string) => string
  cancelled: (card: string, column: string) => string
  /** The owner has not answered yet. */
  moving: (card: string, column: string) => string
  moved: (card: string, column: string, position: number, count: number) => string
  /** The owner refused the move. */
  returned: (card: string, column: string) => string
  fixed: (card: string) => string
}

export interface KanbanOptions {
  /** The board only shows this data. A move changes nothing until the owner supplies new columns. */
  columns?: readonly KanbanColumn[]
  /** Leave `columns` as they are to refuse the move. Return a promise, or pass one to `move.waitUntil`, to answer later. */
  onMove?: (move: KanbanMoveEvent) => unknown
  /** Hides every control that moves a card. */
  readOnly?: boolean
  /** Level of the column headings. Defaults to 3. */
  headingLevel?: number
  labels?: Partial<KanbanLabels>
  i18n?: I18nContextValue
}

type Attributes = Record<string, string | undefined>

export interface KanbanCardView {
  card: KanbanCard
  key: string
  /** Shown in its new place while the owner decides. */
  pending: boolean
  /** Shared by the two buttons. One card on the board holds the tab stop. */
  tabIndex: 0 | -1
  attributes: Attributes
  handleAttributes: Attributes
  menuButtonAttributes: Attributes
}

export interface KanbanColumnView {
  column: KanbanColumn
  key: string
  /** Visible count, such as `2/3`. `countLabel` says the same to assistive technology. */
  countText: string
  countLabel: string
  cards: KanbanCardView[]
  attributes: Attributes
  titleAttributes: Attributes
  listAttributes: Attributes
}

export interface KanbanMenuItem {
  key: string
  label: string
  hint?: string
  disabled: boolean
  attributes: Attributes
}

export interface KanbanMenuView {
  label: string | undefined
  items: KanbanMenuItem[]
}

export interface KanbanPlace { column: string; index: number }
type KanbanDragMode = 'keyboard' | 'pointer'
interface ArrangedColumn { column: KanbanColumn; cards: KanbanCard[] }
interface LocatedCard extends KanbanPlace { card: KanbanCard }

const defaultLabels: KanbanLabels = {
  instructions: 'Press Space or Enter to pick up the card, the arrow keys to choose a place, Space or Enter to drop it, and Escape to cancel. The arrow keys alone go to other cards.',
  move: card => `Move ${card}`,
  moveTo: card => `Move ${card} to…`,
  moveUp: 'Move up',
  moveDown: 'Move down',
  toColumn: column => `Move to ${column}`,
  full: 'Full',
  empty: 'No cards',
  count: (count, limit) => {
    const cards = `${count} ${count === 1 ? 'card' : 'cards'}`
    return limit === undefined ? cards : `${cards}, limit ${limit}`
  },
  lifted: (card, column, position, count) => `Picked up ${card}. ${column}, position ${position} of ${count}.`,
  over: (column, position, count) => `${column}, position ${position} of ${count}.`,
  columnFull: column => `${column} is full.`,
  cancelled: (card, column) => `Move cancelled. ${card} stays in ${column}.`,
  moving: (card, column) => `Moving ${card} to ${column}…`,
  moved: (card, column, position, count) => `${card} moved to ${column}, position ${position} of ${count}.`,
  returned: (card, column) => `${card} was not moved. It is back in ${column}.`,
  fixed: card => `${card} cannot be moved.`,
}

const clamp = (value: number, max: number) => Math.max(0, Math.min(value, max))

function locate(columns: readonly ArrangedColumn[], value: string | undefined): LocatedCard | undefined {
  if (value === undefined) return
  for (const { column, cards } of columns) {
    const index = cards.findIndex(card => card.value === value)
    if (index >= 0) return { card: cards[index]!, column: column.value, index }
  }
  return undefined
}

/** The columns after a move. The given columns are not changed, so the owner can keep them to undo it. */
export function moveKanbanCard<Column extends KanbanColumn>(columns: readonly Column[], { card, from, to, index }: KanbanMove): Column[] {
  const moved = columns.find(({ value }) => value === from)?.cards.find(({ value }) => value === card)
  if (!moved || !columns.some(({ value }) => value === to)) return [...columns]
  return columns.map(column => {
    if (column.value !== from && column.value !== to) return column
    const cards = column.cards.filter(({ value }) => value !== card)
    if (column.value === to) cards.splice(index, 0, moved)
    return { ...column, cards }
  })
}

/** What the board shows and which moves it allows, without any DOM. The owner's `columns` are never changed. */
export class KanbanState {
  options: KanbanOptions = {}
  labels = defaultLabels
  drag: { card: string; mode: KanbanDragMode; target: KanbanPlace | undefined } | undefined
  menuCard: string | undefined
  private data: ArrangedColumn[] = []
  /** Moves the owner has not answered, shown on top of the data. */
  private pending: KanbanMove[] = []
  private answered: KanbanMove[] = []
  private active: { card: string } & KanbanPlace | undefined
  private arranged: ArrangedColumn[] = []
  private cachedColumns: KanbanColumnView[] | undefined

  constructor(options: KanbanOptions = {}) { this.sync(options) }

  /** Accept the owner's current options. Safe while rendering. */
  sync(options: KanbanOptions) {
    this.options = options
    const { i18n, labels } = options
    this.labels = !i18n
      ? { ...defaultLabels, ...labels }
      : {
          instructions: labels?.instructions ?? i18n.t('kanban.instructions', defaultLabels.instructions),
          move: labels?.move ?? (card => i18n.t('kanban.move', 'Move {card}', { card })),
          moveTo: labels?.moveTo ?? (card => i18n.t('kanban.moveTo', 'Move {card} to…', { card })),
          moveUp: labels?.moveUp ?? i18n.t('kanban.moveUp', defaultLabels.moveUp),
          moveDown: labels?.moveDown ?? i18n.t('kanban.moveDown', defaultLabels.moveDown),
          toColumn: labels?.toColumn ?? (column => i18n.t('kanban.toColumn', 'Move to {column}', { column })),
          full: labels?.full ?? i18n.t('kanban.full', defaultLabels.full),
          empty: labels?.empty ?? i18n.t('kanban.empty', defaultLabels.empty),
          count: labels?.count ?? ((count, limit) => {
            const cards = i18n.t('kanban.cards', { one: '{count} card', other: '{count} cards' }, { count })
            return limit === undefined ? cards : i18n.t('kanban.cardsWithLimit', '{cards}, limit {limit}', { cards, limit })
          }),
          lifted: labels?.lifted ?? ((card, column, position, count) => i18n.t('kanban.lifted', 'Picked up {card}. {column}, position {position} of {count}.', { card, column, position, count })),
          over: labels?.over ?? ((column, position, count) => i18n.t('kanban.over', '{column}, position {position} of {count}.', { column, position, count })),
          columnFull: labels?.columnFull ?? (column => i18n.t('kanban.columnFull', '{column} is full.', { column })),
          cancelled: labels?.cancelled ?? ((card, column) => i18n.t('kanban.cancelled', 'Move cancelled. {card} stays in {column}.', { card, column })),
          moving: labels?.moving ?? ((card, column) => i18n.t('kanban.moving', 'Moving {card} to {column}…', { card, column })),
          moved: labels?.moved ?? ((card, column, position, count) => i18n.t('kanban.moved', '{card} moved to {column}, position {position} of {count}.', { card, column, position, count })),
          returned: labels?.returned ?? ((card, column) => i18n.t('kanban.returned', '{card} was not moved. It is back in {column}.', { card, column })),
          fixed: labels?.fixed ?? (card => i18n.t('kanban.fixed', '{card} cannot be moved.', { card })),
        }
    const columnKeys = new Set<string>()
    const cardKeys = new Set<string>()
    this.data = []
    for (const column of options.columns ?? []) {
      if (columnKeys.has(column.value)) continue
      columnKeys.add(column.value)
      const cards: KanbanCard[] = []
      for (const card of column.cards) {
        if (cardKeys.has(card.value)) continue
        cardKeys.add(card.value)
        cards.push(card)
      }
      this.data.push({ column, cards })
    }
    this.arrange()
  }

  /** A copy with other options, for a renderer that may discard what it renders. */
  fork(options: KanbanOptions): KanbanState {
    const copy = new KanbanState()
    copy.drag = this.drag
    copy.menuCard = this.menuCard
    copy.pending = this.pending
    copy.active = this.active
    copy.sync(options)
    return copy
  }

  private arrange() {
    const columns = this.data.map(({ column, cards }) => ({ column, cards: [...cards] }))
    for (const { card, to, index } of this.pending) {
      const place = locate(columns, card)
      const target = columns.find(({ column }) => column.value === to)
      if (!place || !target) continue
      columns.find(({ column }) => column.value === place.column)!.cards.splice(place.index, 1)
      target.cards.splice(clamp(index, target.cards.length), 0, place.card)
    }
    this.arranged = columns
    // The owner may remove or lock what is being moved at any time.
    if (this.drag && !this.canMove(this.drag.card)) this.drag = undefined
    if (this.drag?.target) this.drag = { ...this.drag, target: this.fit(this.drag.card, this.drag.target) ?? this.fallback(this.drag) }
    if (!this.canMove(this.menuCard)) this.menuCard = undefined
    this.cachedColumns = undefined
  }

  private fallback({ card, mode }: { card: string; mode: KanbanDragMode }) {
    return mode === 'keyboard' ? this.place(card) : undefined
  }
  private column(value: string) { return this.arranged.find(({ column }) => column.value === value) }
  private fit(card: string, { column, index }: KanbanPlace): KanbanPlace | undefined {
    return this.accepts(column, card) ? { column, index: clamp(index, this.others(column, card).length) } : undefined
  }

  /** Cards of a column without the one being moved, which is how positions are counted. */
  others(column: string, card: string) { return this.column(column)?.cards.filter(({ value }) => value !== card) ?? [] }
  columnLabel(value: string) { return this.column(value)?.column.label ?? value }
  /** Where the board shows the card now. */
  place(card: string | undefined): LocatedCard | undefined { return locate(this.arranged, card) }
  isPending(card: string) { return this.pending.some(move => move.card === card) }
  canMove(card: string | undefined): boolean {
    const place = this.place(card)
    return Boolean(place) && !this.options.readOnly && !place!.card.disabled && !this.isPending(place!.card.value)
  }
  accepts(column: string, card: string): boolean {
    const target = this.column(column)
    if (!target) return false
    const { limit } = target.column
    return limit === undefined || target.cards.length < limit || this.place(card)?.column === column
  }

  get columns(): KanbanColumnView[] { return this.cachedColumns ??= this.createColumns() }

  private createColumns(): KanbanColumnView[] {
    const { drag, labels } = this
    const tabStop = this.tabStop
    const origin = this.place(drag?.card)
    const target = drag?.target
    // The card's own place needs no marker.
    const marked = target && origin && !(target.column === origin.column && target.index === origin.index) ? target : undefined
    const followers = marked && this.others(marked.column, drag!.card)
    const before = followers?.[marked!.index]?.value
    const after = before === undefined ? followers?.at(-1)?.value : undefined
    return this.arranged.map(({ column, cards }) => {
      const { limit } = column
      const over = marked?.column === column.value
      return {
        column,
        key: column.value,
        countText: limit === undefined ? String(cards.length) : `${cards.length}/${limit}`,
        countLabel: labels.count(cards.length, limit),
        attributes: {
          role: 'group',
          'aria-label': column.label,
          'data-kanban-column': column.value,
          'data-full': limit !== undefined && cards.length >= limit ? 'true' : undefined,
          'data-over-limit': limit !== undefined && cards.length > limit ? 'true' : undefined,
          'data-over': over ? 'true' : undefined,
          'data-blocked': drag && !this.accepts(column.value, drag.card) ? 'true' : undefined,
        },
        titleAttributes: { role: 'heading', 'aria-level': String(this.options.headingLevel ?? 3) },
        listAttributes: {
          // Safari drops the list role when the markers are hidden.
          role: 'list',
          'data-drop': over && !followers!.length ? 'inside' : undefined,
        },
        cards: cards.map(card => {
          const pending = this.isPending(card.value)
          const fixed = card.disabled || pending ? 'true' : undefined
          return {
            card,
            key: card.value,
            pending,
            tabIndex: card.value === tabStop ? 0 : -1,
            attributes: {
              'data-kanban-card': card.value,
              'data-disabled': card.disabled ? 'true' : undefined,
              'data-pending': pending ? 'true' : undefined,
              'data-lifted': drag?.card === card.value ? drag.mode : undefined,
              'data-drop': over ? (card.value === before ? 'before' : card.value === after ? 'after' : undefined) : undefined,
            },
            handleAttributes: {
              'aria-label': labels.move(card.label),
              'aria-description': labels.instructions,
              'aria-disabled': fixed,
              'data-kanban-control': 'handle',
            },
            menuButtonAttributes: {
              'aria-label': labels.moveTo(card.label),
              'aria-haspopup': 'menu',
              'aria-expanded': String(this.menuCard === card.value),
              'aria-disabled': fixed,
              'data-kanban-control': 'menu',
            },
          }
        }),
      }
    })
  }

  get menu(): KanbanMenuView {
    const place = this.place(this.menuCard)
    if (!place) return { label: undefined, items: [] }
    const { labels } = this
    const last = this.column(place.column)!.cards.length - 1
    const item = (key: string, label: string, disabled: boolean, hint?: string): KanbanMenuItem => ({
      key, label, disabled, hint: disabled ? hint : undefined,
      attributes: { role: 'menuitem', 'aria-disabled': disabled ? 'true' : undefined, 'data-disabled': disabled ? 'true' : undefined, 'data-kanban-item': key },
    })
    return {
      label: labels.moveTo(place.card.label),
      items: [
        item('up', labels.moveUp, place.index === 0),
        item('down', labels.moveDown, place.index === last),
        ...this.arranged.filter(({ column }) => column.value !== place.column).map(({ column }) =>
          item(`column:${column.value}`, labels.toColumn(column.label), !this.accepts(column.value, place.card.value), labels.full)),
      ],
    }
  }

  /** The active card, or the closest one left after it was removed. */
  get tabStop(): string | undefined {
    if (this.options.readOnly) return
    const { active } = this
    if (active) {
      if (this.place(active.card)) return active.card
      const cards = this.column(active.column)?.cards
      if (cards?.length) return cards[clamp(active.index, cards.length - 1)]!.value
    }
    return this.arranged.find(({ cards }) => cards.length)?.cards[0]!.value
  }
  /** Returns whether the tab stop moved. */
  setActive(card: string): boolean {
    const place = this.place(card)
    if (!place) return false
    const moved = this.tabStop !== card
    this.active = { card, column: place.column, index: place.index }
    if (moved) this.cachedColumns = undefined
    return moved
  }

  /** The card an arrow key goes to. Sideways it skips empty columns and keeps the height. */
  neighbour(card: string, rows: number, columns: number): string | undefined {
    const place = this.place(card)
    if (!place) return
    if (!columns) {
      const { cards } = this.column(place.column)!
      return cards[clamp(place.index + rows, cards.length - 1)]!.value
    }
    for (let at = this.arranged.findIndex(({ column }) => column.value === place.column) + columns; ; at += columns) {
      const next = this.arranged[at]
      if (!next) return
      if (next.cards.length) return next.cards[clamp(place.index, next.cards.length - 1)]!.value
    }
  }

  lift(card: string, mode: KanbanDragMode): boolean {
    if (!this.canMove(card)) return false
    const { column, index } = this.place(card)!
    this.drag = { card, mode, target: { column, index } }
    this.menuCard = undefined
    this.cachedColumns = undefined
    return true
  }
  /** Returns whether the target changed. A place that does not accept the card clears it. */
  aim(place: KanbanPlace | undefined): boolean {
    const { drag } = this
    if (!drag) return false
    const target = place && this.fit(drag.card, place)
    if (target?.column === drag.target?.column && target?.index === drag.target?.index) return false
    this.drag = { ...drag, target }
    this.cachedColumns = undefined
    return true
  }
  /** Aims at the next column that has room. Returns the full columns it had to skip. */
  aimSideways(direction: 1 | -1): { moved: boolean; skipped: string[] } {
    const { drag } = this
    const skipped: string[] = []
    if (!drag?.target) return { moved: false, skipped }
    const { column, index } = drag.target
    for (let at = this.arranged.findIndex(entry => entry.column.value === column) + direction; ; at += direction) {
      const next = this.arranged[at]?.column
      if (!next) return { moved: false, skipped }
      if (this.accepts(next.value, drag.card)) return { moved: this.aim({ column: next.value, index }), skipped }
      skipped.push(next.label)
    }
  }
  /** Ends the drag. Returns the move, or `undefined` when the card would stay where it is. */
  drop(): KanbanMove | undefined {
    const { drag } = this
    this.cancel()
    return drag?.target && this.moveTo(drag.card, drag.target)
  }
  cancel() {
    this.drag = undefined
    this.cachedColumns = undefined
  }

  openMenu(card: string | undefined): boolean {
    if (card !== undefined && !this.canMove(card)) return false
    this.menuCard = card
    this.cachedColumns = undefined
    return true
  }
  /** Closes the menu and returns the chosen move. */
  choose(key: string): KanbanMove | undefined {
    const place = this.place(this.menuCard)
    this.openMenu(undefined)
    if (!place) return
    const { value } = place.card
    if (key === 'up') return this.moveTo(value, { column: place.column, index: place.index - 1 })
    if (key === 'down') return this.moveTo(value, { column: place.column, index: place.index + 1 })
    const column = key.slice('column:'.length)
    return this.moveTo(value, { column, index: this.others(column, value).length })
  }

  private moveTo(card: string, place: KanbanPlace): KanbanMove | undefined {
    const origin = this.place(card)
    const target = this.canMove(card) ? this.fit(card, place) : undefined
    if (!origin || !target || (origin.column === target.column && origin.index === target.index)) return
    return { card, from: origin.column, to: target.column, fromIndex: origin.index, index: target.index }
  }

  /** Show the move until `answer`. */
  begin(move: KanbanMove) {
    // New arrays, because a fork may still hold the previous ones.
    this.pending = [...this.pending, move]
    this.arrange()
  }
  answer(move: KanbanMove) {
    this.pending = this.pending.filter(other => other !== move)
    this.answered.push(move)
    this.arrange()
  }
  /** Say what became of the answered moves. Call it once the owner's new data has been rendered. */
  takeResults(): string[] {
    const messages: string[] = []
    for (const move of this.answered.splice(0)) {
      const place = locate(this.data, move.card)
      if (!place) continue
      const accepted = place.column === move.to && (move.from !== move.to || place.index !== move.fromIndex)
      const count = this.data.find(({ column }) => column.value === place.column)!.cards.length
      messages.push(accepted
        ? this.labels.moved(place.card.label, this.columnLabel(place.column), place.index + 1, count)
        : this.labels.returned(place.card.label, this.columnLabel(place.column)))
    }
    return messages
  }
}

type KanbanControl = 'handle' | 'menu'

interface PointerSession {
  card: string
  x: number
  y: number
  /** Where the press started. */
  startX: number
  startY: number
  pointerId: number
  end: AbortController
  ghost?: HTMLElement
  frame?: number
}

const dragThreshold = 5
const scrollEdge = 48
const scrollStep = 12
const rowKeys: Record<string, number | undefined> = { ArrowDown: 1, ArrowUp: -1, Home: -Infinity, End: Infinity }
const embeddedControls = 'button, input, select, textarea, label, summary, a[href], audio, video, [contenteditable]:not([contenteditable="false"])'

/** Keyboard, pointer, menu, focus and announcements. Adapters render `state.columns` and `state.menu` inside `root`. */
export class KanbanController {
  private announcer: Announcer | undefined
  private typeahead = new CollectionTypeahead()
  private signal: AbortSignal | undefined
  private session: PointerSession | undefined
  private last: { card: string; control: KanbanControl } | undefined
  private focusInside = false
  private lostNode: Element | undefined
  /** The card whose menu is in the top layer. */
  private menuShown: string | undefined
  /** The menu that was open when a press started, because the browser closes it before the click arrives. */
  private pressedMenu: string | undefined
  private swallowClick = false
  private cardNodes = new Map<string, HTMLElement>()

  constructor(readonly state: KanbanState, private root: HTMLElement, private render: () => void) {}

  connect(signal: AbortSignal) {
    if (signal.aborted) return
    this.signal = signal
    this.announcer = new Announcer()
    const listen = <K extends keyof HTMLElementEventMap>(type: K, listener: (event: HTMLElementEventMap[K]) => void, capture = false) =>
      this.root.addEventListener(type, listener, { signal, capture })
    listen('click', event => {
      if (!this.swallowClick) return
      event.preventDefault()
      event.stopPropagation()
    }, true)
    listen('click', event => this.click(event))
    listen('keydown', event => this.keydown(event))
    // Firefox presses a button when Space is released, even if the key press was handled.
    listen('keyup', event => { if (event.key === ' ' && this.control(event)?.control === 'handle') event.preventDefault() })
    listen('pointerdown', event => this.pointerdown(event))
    listen('dragstart', event => { if (this.session) event.preventDefault() })
    listen('focusin', event => this.focusin(event))
    listen('focusout', event => this.focusout(event))
    // It does not bubble, so it is caught on the way down.
    listen('beforetoggle', event => {
      if (event.target !== this.menuNode || (event as ToggleEvent).newState !== 'closed' || this.menuShown === undefined) return
      this.menuShown = undefined
      if (this.state.menuCard === undefined) return
      this.state.openMenu(undefined)
      this.render()
    }, true)
    signal.addEventListener('abort', () => {
      this.endSession()
      this.state.cancel()
      this.state.openMenu(undefined)
      this.menuShown = undefined
      this.focusInside = false
      this.announcer?.dispose()
      this.cardNodes.clear()
    }, { once: true })
  }

  /** Call after every render, once the columns are in the document. */
  paint() {
    if (!this.signal || this.signal.aborted) return
    if (this.session?.ghost && this.state.drag?.mode !== 'pointer') this.endSession()
    this.paintMenu()
    const results = this.state.takeResults()
    if (results.length) this.announcer!.announce(results.join(' '))
    // A moved card is a new element in another list, so the browser drops its focus.
    if ((this.focusInside || this.lostNode) && document.activeElement === document.body) this.focusCard()
    this.lostNode = undefined
  }

  /** Focus the card that holds the tab stop. */
  focus(options?: FocusOptions) { this.focusControl(this.state.tabStop, 'handle', options) }

  private focusCard() {
    const { last } = this
    const card = last && this.state.place(last.card) ? last.card : this.state.tabStop
    if (this.focusControl(card, last?.control ?? 'handle')) return
    const columns = this.root.querySelector<HTMLElement>('.kanban-columns')
    if (!columns) return
    columns.tabIndex = -1
    columns.focus()
    this.focusInside = false
  }

  private focusControl(card: string | undefined, control: KanbanControl, options?: FocusOptions): boolean {
    const node = card === undefined ? undefined : this.cardNode(card)
    const button = node && this.own(node, `[data-kanban-control="${control}"]`)[0]
    if (!button) return false
    button.focus(options)
    if (!options?.preventScroll) node.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    return true
  }

  /** Custom card content may contain another board. */
  private own(parent: HTMLElement, selector: string): HTMLElement[] {
    return [...parent.querySelectorAll<HTMLElement>(selector)].filter(node => node.closest('.kanban') === this.root)
  }
  /** Finding one node reads the whole board, and a pointer move needs every card of a column. */
  private cardNode(card: string): HTMLElement | undefined {
    const known = this.cardNodes.get(card)
    if (known && known.dataset.kanbanCard === card && known.closest('.kanban') === this.root) return known
    this.cardNodes = new Map()
    for (const node of this.own(this.root, '[data-kanban-card]')) {
      const { kanbanCard } = node.dataset
      if (kanbanCard !== undefined && !this.cardNodes.has(kanbanCard)) this.cardNodes.set(kanbanCard, node)
    }
    return this.cardNodes.get(card)
  }
  private get menuNode() { return this.own(this.root, '.kanban-menu')[0] }

  private eventCard(event: Event): string | undefined {
    let node = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-kanban-card]') : null
    while (node && node.closest('.kanban') !== this.root) node = node.parentElement?.closest<HTMLElement>('[data-kanban-card]') ?? null
    return node?.dataset.kanbanCard
  }
  private control(event: Event): { card: string; control: KanbanControl } | undefined {
    const node = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-kanban-control]') : null
    if (!node || node.closest('.kanban') !== this.root) return
    const card = this.eventCard(event)
    return card === undefined ? undefined : { card, control: node.dataset.kanbanControl as KanbanControl }
  }
  private menuItem(event: Event): HTMLElement | undefined {
    const node = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-kanban-item]') : null
    return node && node.closest('.kanban') === this.root ? node : undefined
  }
  private label(card: string) { return this.state.place(card)?.card.label ?? card }

  /** Answers a key press at once, unlike the result of a move, which can wait for its turn. */
  private say(message: string) { this.announcer?.announce(message, 'assertive') }

  private refuse(card: string) {
    const place = this.state.place(card)
    if (!place) return
    this.say(this.state.isPending(card)
      ? this.state.labels.moving(place.card.label, this.state.columnLabel(place.column))
      : this.state.labels.fixed(place.card.label))
  }

  private commit(move: KanbanMove) {
    const { state } = this
    const waiting: PromiseLike<unknown>[] = []
    let handling = true
    state.begin(move)
    const event: KanbanMoveEvent = {
      ...move,
      waitUntil: promise => {
        if (!handling) throw new Error('Call waitUntil while the move event is being handled')
        waiting.push(promise)
      },
    }
    try {
      const result = state.options.onMove?.(event)
      if (typeof (result as PromiseLike<unknown> | undefined)?.then === 'function') waiting.push(result as PromiseLike<unknown>)
    } catch (error) { reportError(error) }
    handling = false
    const answer = () => {
      state.answer(move)
      if (this.signal && !this.signal.aborted) this.render()
    }
    if (!waiting.length) { answer(); return }
    this.render()
    this.announcer?.announce(state.labels.moving(this.label(move.card), state.columnLabel(move.to)))
    // A rejection only ends the wait. The data says whether the card moved.
    void Promise.allSettled(waiting).then(answer)
  }

  private cancel(message?: string) {
    const { drag, labels } = this.state
    if (!drag) return
    this.state.cancel()
    this.render()
    const place = this.state.place(drag.card)
    if (place) this.say([message, labels.cancelled(place.card.label, this.state.columnLabel(place.column))].filter(Boolean).join(' '))
  }

  private focusin(event: FocusEvent) {
    this.focusInside = true
    this.lostNode = undefined
    const control = this.control(event)
    if (control) this.last = control
    const card = this.eventCard(event)
    if (card !== undefined && this.state.setActive(card)) this.render()
  }

  private focusout(event: FocusEvent) {
    const node = event.target as Element
    if (this.state.drag?.mode === 'keyboard') {
      // A re-render may replace the button, and another window may take focus. Only the user leaving it cancels.
      queueMicrotask(() => { if (node.isConnected && document.activeElement !== node && this.state.drag?.mode === 'keyboard') this.cancel() })
    }
    if (event.relatedTarget instanceof Node && this.root.contains(event.relatedTarget)) return
    this.focusInside = false
    this.typeahead.reset()
    if (event.relatedTarget) return
    // Browsers report a removed node as an ordinary focus loss. Rendering paints before the microtask, so a node
    // that is still in the document by then was left by the user.
    this.lostNode = node
    queueMicrotask(() => { if (this.lostNode === node && node.isConnected) this.lostNode = undefined })
  }

  private click(event: MouseEvent) {
    const { pressedMenu } = this
    this.pressedMenu = undefined
    if (event.defaultPrevented) return
    const item = this.menuItem(event)
    if (item) { this.choose(item); return }
    const control = this.control(event)
    if (!control) return
    this.cancel()
    if (pressedMenu === control.card || this.state.menuCard === control.card) this.closeMenu()
    // Assistive technology presses the handle without a key or a drag, so it also gets the menu.
    else if (this.state.openMenu(control.card)) {
      this.last = control
      this.render()
    } else this.refuse(control.card)
  }

  private choose(item: HTMLElement) {
    if (item.getAttribute('aria-disabled') === 'true') return
    this.focusMenuButton()
    const move = this.state.choose(item.dataset.kanbanItem!)
    if (move) this.commit(move)
    else this.render()
  }

  private closeMenu() {
    if (this.state.menuCard === undefined) return
    this.focusMenuButton()
    this.state.openMenu(undefined)
    this.render()
  }
  /** Before the items disappear, so focus is never lost in between. */
  private focusMenuButton() { this.focusControl(this.state.menuCard, this.last?.control ?? 'menu', { preventScroll: true }) }

  private paintMenu() {
    const { menuCard } = this.state
    if (menuCard === this.menuShown) return
    const menu = this.menuNode
    if (!menu) return
    if (this.menuShown !== undefined) {
      // Cleared first: closing it here is not the user's request.
      this.menuShown = undefined
      menu.hidePopover?.()
    }
    if (menuCard === undefined) return
    this.menuShown = menuCard
    const node = this.cardNode(menuCard)
    const source = node && this.own(node, `[data-kanban-control="${this.last?.control ?? 'menu'}"]`)[0]
    // The source is the anchor of the menu.
    ;(menu as { showPopover?: (options?: { source?: HTMLElement }) => void }).showPopover?.({ source })
    this.menuItems().find(item => item.getAttribute('aria-disabled') !== 'true')?.focus()
  }

  private menuItems() { return this.menuNode ? this.own(this.menuNode, '[data-kanban-item]') : [] }

  private menuKeydown(event: KeyboardEvent, item: HTMLElement) {
    const items = this.menuItems()
    const index = items.indexOf(item)
    let next: HTMLElement | undefined
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      this.closeMenu()
      return
    }
    if (event.key === 'Tab') { this.closeMenu(); return }
    if (event.key === 'ArrowDown') next = items[(index + 1) % items.length]
    else if (event.key === 'ArrowUp') next = items[(index - 1 + items.length) % items.length]
    else if (event.key === 'Home') next = items[0]
    else if (event.key === 'End') next = items.at(-1)
    else if (event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const match = this.typeahead.search(items.map(node => ({ key: node.dataset.kanbanItem!, textValue: node.textContent ?? '' })), item.dataset.kanbanItem, event.key)
      next = items.find(node => node.dataset.kanbanItem === match)
    }
    if (!next) return
    event.preventDefault()
    next.focus()
  }

  private keydown(event: KeyboardEvent) {
    this.pressedMenu = undefined
    if (event.defaultPrevented || event.isComposing) return
    const item = this.menuItem(event)
    if (item) { this.menuKeydown(event, item); return }
    const control = this.control(event)
    if (!control || this.session?.ghost || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const { drag } = this.state
    const lifted = drag?.mode === 'keyboard' && drag.card === control.card && control.control === 'handle'
    const columns = inlineArrowStep(event.key, this.root) ?? 0
    const rows = rowKeys[event.key] ?? 0
    if ((event.key === 'Enter' || event.key === ' ') && control.control === 'handle') {
      event.preventDefault()
      if (event.repeat) return
      if (lifted) this.dropLifted()
      else this.lift(control.card)
    } else if (event.key === 'Escape' && lifted) {
      event.preventDefault()
      event.stopPropagation()
      this.cancel()
    } else if (rows || columns) {
      event.preventDefault()
      if (lifted) this.step(rows, columns)
      else this.focusControl(this.state.neighbour(control.card, rows, columns), control.control)
    }
  }

  private lift(card: string) {
    if (!this.state.lift(card, 'keyboard')) { this.refuse(card); return }
    this.render()
    const { column, index } = this.state.place(card)!
    this.say(this.state.labels.lifted(this.label(card), this.state.columnLabel(column), index + 1, this.state.others(column, card).length + 1))
  }

  private step(rows: number, direction: 1 | -1 | 0) {
    const { state } = this
    const { labels } = state
    const { target } = state.drag!
    if (!target) return
    let moved: boolean
    let skipped: string[] = []
    if (direction) ({ moved, skipped } = state.aimSideways(direction))
    else moved = state.aim({ column: target.column, index: target.index + rows })
    const messages = skipped.map(labels.columnFull)
    if (moved) {
      this.render()
      const { card, target: next } = state.drag!
      const others = state.others(next!.column, card)
      messages.push(labels.over(state.columnLabel(next!.column), next!.index + 1, others.length + 1))
      const marker = others[Math.min(next!.index, others.length - 1)]
      const node = marker ? this.cardNode(marker.value) : this.columnNodes().find(({ dataset }) => dataset.kanbanColumn === next!.column)
      node?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    }
    if (messages.length) this.say(messages.join(' '))
  }

  private dropLifted() {
    const { card } = this.state.drag!
    const move = this.state.drop()
    if (move) { this.commit(move); return }
    this.render()
    this.say(this.state.labels.cancelled(this.label(card), this.state.columnLabel(this.state.place(card)!.column)))
  }

  private columnNodes() { return this.own(this.root, '[data-kanban-column]') }

  private pointerdown(event: PointerEvent) {
    this.pressedMenu = this.state.menuCard
    this.swallowClick = false
    if (event.button !== 0 || !event.isPrimary || event.defaultPrevented || this.session) return
    const card = this.eventCard(event)
    if (card === undefined || !this.state.canMove(card)) return
    // Touch scrolls the board from anywhere else on the card.
    if (this.control(event)?.control !== 'handle'
      && (event.pointerType === 'touch' || (event.target as Element).closest(embeddedControls))) return
    const end = new AbortController()
    const { clientX: x, clientY: y, pointerId } = event
    this.session = { card, x, y, startX: x, startY: y, pointerId, end }
    const listen = (type: string, listener: (event: PointerEvent) => void) =>
      document.addEventListener(type, event => { if ((event as PointerEvent).pointerId === pointerId) listener(event as PointerEvent) }, { signal: end.signal })
    listen('pointermove', move => this.pointermove(move))
    listen('pointerup', () => this.pointerup())
    listen('pointercancel', () => { this.endSession(); this.cancel() })
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !this.session?.ghost) return
      event.preventDefault()
      event.stopPropagation()
      this.endSession()
      this.cancel()
    }, { signal: end.signal, capture: true })
  }

  private pointermove(event: PointerEvent) {
    const { session } = this
    if (!session) return
    session.x = event.clientX
    session.y = event.clientY
    if (!session.ghost) {
      if (Math.hypot(session.x - session.startX, session.y - session.startY) < dragThreshold) return
      this.cancel()
      if (!this.state.lift(session.card, 'pointer')) { this.endSession(); return }
      session.ghost = this.createGhost(session.card)
      // The board stays in the document, while the owner may re-render the card under the finger.
      try { this.root.setPointerCapture?.(session.pointerId) } catch { /* The pointer is already gone. */ }
      this.render()
      const scroll = () => {
        if (!this.session?.ghost) return
        if (this.scrollAtEdges(this.session)) this.aimAtPointer(this.session)
        this.session.frame = requestAnimationFrame(scroll)
      }
      session.frame = requestAnimationFrame(scroll)
    }
    session.ghost.style.translate = `${session.x - session.startX}px ${session.y - session.startY}px`
    this.aimAtPointer(session)
  }

  private pointerup() {
    const { session } = this
    if (!session) return
    const column = this.columnAt(session)
    this.endSession()
    if (!session.ghost) return
    // The click that ends a drag must not press whatever is under it.
    this.swallowClick = true
    setTimeout(() => { this.swallowClick = false }, 0)
    const { drag } = this.state
    if (!drag) return
    if (!drag.target) {
      this.cancel(column !== undefined && !this.state.accepts(column, drag.card) ? this.state.labels.columnFull(this.state.columnLabel(column)) : undefined)
      return
    }
    const move = this.state.drop()
    if (move) this.commit(move)
    else this.render()
  }

  private endSession() {
    const { session } = this
    if (!session) return
    this.session = undefined
    session.end.abort()
    if (session.frame !== undefined) cancelAnimationFrame(session.frame)
    session.ghost?.remove()
  }

  /** A picture of the card that follows the pointer. The card itself stays, so a touch keeps its target. */
  private createGhost(card: string): HTMLElement {
    const node = this.cardNode(card)!
    const { left, top, width } = node.getBoundingClientRect()
    const ghost = node.cloneNode(true) as HTMLElement
    // A copied radio button would clear the original one, and ids must stay unique.
    for (const copy of [ghost, ...ghost.querySelectorAll('[id], [name]')]) { copy.removeAttribute('id'); copy.removeAttribute('name') }
    for (const name of ['data-kanban-card', 'data-drop', 'data-lifted']) ghost.removeAttribute(name)
    ghost.classList.add('kanban-ghost')
    ghost.setAttribute('aria-hidden', 'true')
    ghost.inert = true
    ghost.popover = 'manual'
    ghost.dir = isRtl(this.root) ? 'rtl' : 'ltr'
    Object.assign(ghost.style, { left: `${left}px`, top: `${top}px`, inlineSize: `${width}px` })
    this.root.append(ghost)
    ghost.showPopover?.()
    return ghost
  }

  private columnAt({ x, y }: PointerSession): string | undefined {
    return this.columnNodes().find(node => {
      const { left, right, top, bottom } = node.getBoundingClientRect()
      return x >= left && x < right && y >= top && y < bottom
    })?.dataset.kanbanColumn
  }

  private aimAtPointer(session: PointerSession) {
    const column = this.columnAt(session)
    let place: KanbanPlace | undefined
    if (column !== undefined) {
      const above = this.state.others(column, session.card).filter(({ value }) => {
        const box = this.cardNode(value)?.getBoundingClientRect()
        return box && box.top + box.height / 2 < session.y
      })
      place = { column, index: above.length }
    }
    if (this.state.aim(place)) this.render()
  }

  private scrollAtEdges({ x, y }: PointerSession): boolean {
    const toward = (at: number, start: number, end: number) => at < start + scrollEdge ? -scrollStep : at > end - scrollEdge ? scrollStep : 0
    let scrolled = false
    const scroll = (node: Element, left: number, top: number) => {
      // rtl: follows the pointer to a physical edge, and scrollLeft grows to the right in both directions.
      const { scrollLeft, scrollTop } = node // rtl: same
      if (left) node.scrollLeft += left // rtl: same
      if (top) node.scrollTop += top
      const moved = node.scrollLeft !== scrollLeft || node.scrollTop !== scrollTop // rtl: same
      scrolled ||= moved
      return moved
    }
    const columns = this.root.querySelector('.kanban-columns')
    if (columns) {
      const { left, right } = columns.getBoundingClientRect()
      scroll(columns, toward(x, Math.max(left, 0), Math.min(right, innerWidth)), 0)
    }
    const list = this.own(this.root, '.kanban-list').find(node => {
      const { left, right } = node.getBoundingClientRect()
      return x >= left && x < right
    })
    if (list) {
      const { top, bottom } = list.getBoundingClientRect()
      if (scroll(list, 0, toward(y, Math.max(top, 0), Math.min(bottom, innerHeight)))) return true
    }
    const page = document.scrollingElement
    if (page) scroll(page, 0, toward(y, 0, innerHeight))
    return scrolled
  }
}
