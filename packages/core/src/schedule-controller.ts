import { Announcer } from './announcer.js'
import { CollectionTypeahead } from './collection.js'
import { inlineArrowStep } from './direction.js'
import { h, viewHtml, ViewRenderer } from './view-node.js'
import type { ViewNode } from './view-node.js'

/** Lets the owner answer a move later. */
export interface ScheduleMoveAnswer {
  /**
   * Show the item in its new place until the promise settles. Then the owner's data decides where it is.
   * Call it while the move is being handled. A handler that returns a promise does the same.
   */
  waitUntil: (promise: PromiseLike<unknown>) => void
}

export interface ScheduleMenuAction { key: string; label: string }

interface ScheduleOptions { readOnly?: boolean }

interface ScheduleDrag<Target> {
  id: string
  mode: 'keyboard' | 'pointer'
  target: Target | undefined
}

interface PointerSession {
  id: string
  key: string
  pointerId: number
  x: number
  y: number
  moving: boolean
  origin: unknown
  end: AbortController
}

interface PendingMove<Move> {
  move: Move
  id: string
  /** Where the item was in the owner's data. */
  before: string | undefined
  /** The owner promised an answer, so the item is shown in its new place. */
  optimistic: boolean
  timer: ReturnType<typeof setTimeout> | undefined
}

const dragThreshold = 5
/** Frameworks render an accepted move within a frame or two. After that the move was refused. */
const answerTime = 150

/**
 * What the five schedules share: focus, keyboard, pointer, menu, server HTML, and telling what became of a move.
 * A subclass describes its elements and decides what a step or a place under the pointer means.
 *
 * Elements that take focus are `stop`s. One stop is in the tab order, and the arrow keys go to the others.
 */
export abstract class ScheduleController<Options extends ScheduleOptions, Target, Move> {
  protected options: Options
  protected drag: ScheduleDrag<Target> | undefined
  private pending: PendingMove<Move>[] = []
  private readonly renderer = new ViewRenderer()
  private readonly typeahead = new CollectionTypeahead()
  private announcer: Announcer | undefined
  private abort: AbortController | undefined
  private session: PointerSession | undefined
  private menuFor: { id: string; key: string } | undefined
  /** The menu that is in the top layer. */
  private menuShown: string | undefined
  /** The menu that was open when a press started, because the browser closes it before the click arrives. */
  private pressedMenu: string | undefined
  private swallowClick = false
  private last: { key: string; id: string | undefined; part: string } | undefined
  private stops = new Map<string, { id: string | undefined; nodes: ViewNode[] }>()
  /** Stop keys in the order of the arrow keys: lines of stops, along `lineAxis`. */
  protected lines: string[][] = []
  protected lineAxis: 'block' | 'inline' = 'block'
  /** Lines side by side, as the 7 days of a month row. The arrow keys go on to the line below or above. */
  protected linesPerRow = 0

  protected constructor(
    protected readonly root: HTMLElement | undefined,
    private readonly readOptions: () => Options,
    /** Class of the root, which starts every other class. */
    private readonly block: string,
    /** Without a menu, an item is not picked up either. Its buttons call `commit` themselves. */
    private readonly features = { menu: true },
  ) {
    this.options = readOptions()
  }

  /** Read controlled values and prepare the data for `view`. */
  protected abstract prepare(): void
  protected abstract view(): ViewNode[]
  protected abstract rootData(): Record<string, string | undefined>
  protected abstract itemTitle(id: string): string | undefined
  protected abstract isLocked(id: string): boolean
  /** Identifies the place of an item in the owner's data, without moves that wait for an answer. */
  protected abstract placeKey(id: string): string | undefined
  /** The place in words. Without a target, the place in the owner's data. */
  protected abstract describe(id: string, target?: Target): string
  protected abstract initialTarget(id: string): Target | undefined
  /** `undefined` when the step leads nowhere. */
  protected abstract step(id: string, target: Target, step: { inline: number; block: number; resize: boolean }): Target | undefined
  protected abstract createMove(id: string, target: Target): Move | undefined
  protected abstract notify(move: Move): unknown
  protected abstract messages(): {
    lifted: (title: string, place: string) => string
    moving: (title: string, place: string) => string
    movedTo: (title: string, place: string) => string
    returned: (title: string, place: string) => string
    cancelled: (title: string) => string
    menu: (title: string) => string
  }
  protected menuActions(_id: string): ScheduleMenuAction[] { return [] }
  protected chooseAction(_id: string, _action: string): Target | undefined { return undefined }
  /** What the pointer holds, measured when the press starts. `false` when the item cannot be dragged from there. */
  protected pointerOrigin(_id: string, _key: string, _event: PointerEvent): unknown { return undefined }
  protected pointerTarget(_id: string, _origin: unknown, _x: number, _y: number): Target | undefined { return undefined }
  /** A click that is not on the move or menu button. */
  protected abstract clicked(target: Element): void

  /** The content for the server. The browser takes over the same elements. */
  html(): string { return viewHtml(this.build()) }

  connect(): void {
    if (!this.root) return
    this.disconnect()
    this.announcer = new Announcer()
    this.abort = new AbortController()
    const { signal } = this.abort
    const listen = <K extends keyof HTMLElementEventMap>(type: K, listener: (event: HTMLElementEventMap[K]) => void, capture = false) =>
      this.root!.addEventListener(type, listener, { signal, capture })
    listen('click', event => {
      if (!this.swallowClick) return
      event.preventDefault()
      event.stopPropagation()
    }, true)
    listen('click', event => this.click(event))
    listen('keydown', event => this.keydown(event))
    // Firefox presses a button when Space is released, even if the key press was handled.
    listen('keyup', event => { if (event.key === ' ' && this.partOf(event.target) === 'handle') event.preventDefault() })
    listen('pointerdown', event => this.pointerdown(event))
    listen('dragstart', event => { if (this.session) event.preventDefault() })
    listen('focusin', event => this.focusin(event))
    listen('focusout', event => this.focusout(event))
    // It does not bubble, so it is caught on the way down.
    listen('beforetoggle', event => {
      if (event.target !== this.menuNode || (event as ToggleEvent).newState !== 'closed' || this.menuShown === undefined) return
      this.menuShown = undefined
      this.menuFor = undefined
      this.render()
    }, true)
    this.connected(signal)
    this.sync()
  }

  /** Extra listeners of a subclass. */
  protected connected(_signal: AbortSignal): void {}

  disconnect(): void {
    this.endSession()
    this.abort?.abort()
    this.abort = undefined
    this.announcer?.dispose()
    this.announcer = undefined
    for (const { timer } of this.pending) clearTimeout(timer)
    this.pending = []
    this.drag = undefined
    this.menuFor = undefined
    this.menuShown = undefined
  }

  /** Call after the owner's options changed. */
  sync(): void {
    if (!this.abort) return
    this.options = this.readOptions()
    this.prepare()
    // The owner may remove or lock what is being moved at any time.
    if (this.drag && !this.canMove(this.drag.id)) {
      const title = this.itemTitle(this.drag.id)
      this.endSession()
      this.drag = undefined
      if (title !== undefined) this.say(this.messages().cancelled(title))
    }
    this.render()
    this.settle()
  }

  protected canMove(id: string): boolean {
    return !this.options.readOnly && this.itemTitle(id) !== undefined && !this.isLocked(id)
      && !this.isPending(id)
  }

  /** The item waits in its new place for the owner's answer. */
  protected isPending(id: string): boolean { return this.pending.some(entry => entry.optimistic && entry.id === id) }

  /** The owner's items with the moves that wait for an answer. */
  protected withPending<Item>(items: readonly Item[], apply: (items: readonly Item[], move: Move) => Item[]): readonly Item[] {
    return this.pending.reduce<readonly Item[]>((all, entry) => entry.optimistic ? apply(all, entry.move) : all, items)
  }

  /** Marks the buttons of one stop. `key` is unique on the page, while an item over midnight has several stops. */
  protected stop(key: string, id: string | undefined, nodes: ViewNode[]): void { this.stops.set(key, { id, nodes }) }

  /** The move and menu buttons of an item. */
  protected controls(id: string, icon: string, labels: { handle: string; menu: string; instructions: string }, attributes: { handle: string; menu: string; className: string; prefix: string }): ViewNode[] {
    const locked = this.isLocked(id)
    // Not `disabled`, which would drop the focus of the button that has just moved the item.
    const waiting = this.isPending(id) ? 'true' : undefined
    const { className, prefix } = attributes
    return [
      h('button', {
        class: `${className} ${prefix}-handle`, type: 'button', disabled: locked, 'aria-disabled': waiting, 'data-schedule-part': 'handle', [attributes.handle]: id,
        'aria-label': labels.handle, 'aria-description': labels.instructions, 'aria-pressed': String(this.drag?.id === id && this.drag.mode === 'keyboard'),
      }, icon),
      h('button', {
        class: `${className} ${prefix}-menu-btn`, type: 'button', disabled: locked, 'aria-disabled': waiting, 'data-schedule-part': 'menu', [attributes.menu]: id,
        'aria-label': labels.menu, 'aria-haspopup': 'menu', 'aria-expanded': String(this.menuFor?.id === id),
      }, '⋯'),
    ]
  }

  private build(): ViewNode[] {
    if (!this.abort) this.prepare()
    this.stops = new Map()
    this.lines = []
    this.linesPerRow = 0
    const nodes = this.view()
    const active = this.tabStop
    for (const [key, stop] of this.stops) {
      for (const node of stop.nodes) node.attrs.tabindex = key === active ? '0' : '-1'
    }
    if (this.features.menu && !this.options.readOnly) {
      const title = this.menuFor && this.itemTitle(this.menuFor.id)
      nodes.push(h('div', { key: 'schedule-menu', class: `${this.menuClass} dropdown`, popover: 'auto', role: 'menu', 'aria-label': title && this.messages().menu(title) },
        this.menuFor && this.menuActions(this.menuFor.id).map(({ key, label }) =>
          h('button', { key, type: 'button', class: 'dropdown-item', role: 'menuitem', tabindex: -1, 'data-action': key }, label))))
    }
    return nodes
  }

  protected render(): void {
    const { root } = this
    if (!root || !this.abort) return
    if (this.menuFor && !this.canMove(this.menuFor.id)) this.menuFor = undefined
    const focused = root.contains(document.activeElement)
    const nodes = this.build()
    for (const [name, value] of Object.entries({
      ...this.rootData(),
      'data-read-only': this.options.readOnly ? 'true' : undefined,
      'data-dragging': this.drag?.mode === 'pointer' ? 'true' : undefined,
    })) {
      if (value === undefined) root.removeAttribute(name)
      else if (root.getAttribute(name) !== value) root.setAttribute(name, value)
    }
    this.renderer.render(root, nodes)
    this.paintMenu()
    // A moved item can be a new element on another day, so the browser drops its focus.
    if (focused && !root.contains(document.activeElement)) this.restoreFocus()
  }

  // ---- Focus -------------------------------------------------------------------------------------------------

  private get tabStop(): string | undefined {
    const { last } = this
    if (last && this.stops.has(last.key)) return last.key
    if (last?.id !== undefined) for (const [key, stop] of this.stops) if (stop.id === last.id) return key
    for (const [key, stop] of this.stops) if (stop.id !== undefined) return key
    return this.stops.keys().next().value
  }

  private stopNode(key: string): HTMLElement | undefined {
    return this.root?.querySelector<HTMLElement>(`[data-schedule-stop="${CSS.escape(key)}"]`) ?? undefined
  }

  /** The buttons of a stop. A stop can also be a button itself. */
  private parts(node: HTMLElement): HTMLElement[] {
    return [...node.matches('[data-schedule-part]') ? [node] : [], ...node.querySelectorAll<HTMLElement>('[data-schedule-part]')]
  }

  private focusStop(key: string | undefined, part: string): boolean {
    const node = key === undefined ? undefined : this.stopNode(key)
    if (!node) return false
    const enabled = this.parts(node).filter(button => !button.matches(':disabled'))
    const button = enabled.find(({ dataset }) => dataset.schedulePart === part) ?? enabled[0]
    if (!button) return false
    button.focus()
    node.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    return true
  }

  private restoreFocus(): void { this.focusStop(this.tabStop, this.last?.part ?? 'open') }

  private stopOf(target: EventTarget | null): string | undefined {
    return target instanceof Element ? target.closest<HTMLElement>('[data-schedule-stop]')?.dataset.scheduleStop : undefined
  }
  private partOf(target: EventTarget | null): string | undefined {
    return target instanceof Element ? target.closest<HTMLElement>('[data-schedule-part]')?.dataset.schedulePart : undefined
  }

  private focusin(event: FocusEvent): void {
    const key = this.stopOf(event.target)
    const part = this.partOf(event.target)
    if (key === undefined || part === undefined || !this.stops.has(key)) return
    const previous = this.tabStop
    this.last = { key, id: this.stops.get(key)!.id, part }
    if (previous === key) return
    for (const [stop, tabindex] of [[previous, '-1'], [key, '0']] as const) {
      const node = stop === undefined ? undefined : this.stopNode(stop)
      for (const button of node ? this.parts(node) : []) this.renderer.setAttribute(button, 'tabindex', tabindex)
    }
  }

  private focusout(event: FocusEvent): void {
    this.typeahead.reset()
    if (this.drag?.mode !== 'keyboard') return
    const node = event.target as Element
    // A render may replace the button, and another window may take focus. Only the user leaving it cancels.
    queueMicrotask(() => { if (node.isConnected && document.activeElement !== node && this.drag?.mode === 'keyboard') this.cancel() })
  }

  /** The stop an arrow key goes to. */
  private neighbour(key: string, inline: number, block: number): string | undefined {
    const at = this.lines.findIndex(line => line.includes(key))
    if (at < 0) return undefined
    const line = this.lines[at]!
    const index = line.indexOf(key)
    const along = this.lineAxis === 'block' ? block : inline
    const across = this.lineAxis === 'block' ? inline : block
    if (along) {
      const next = Math.max(0, Math.min(line.length - 1, index + along))
      if (next !== index || !this.linesPerRow) return line[next]
      if (Math.abs(along) !== 1) return undefined
      for (let other = at + along * this.linesPerRow; this.lines[other]; other += along * this.linesPerRow) {
        const target = this.lines[other]!
        if (target.length) return target.at(along > 0 ? 0 : -1)
      }
      return undefined
    }
    for (let other = at + across; this.lines[other]; other += across) {
      const target = this.lines[other]!
      if (target.length) return target[Math.min(index, target.length - 1)]
    }
    return undefined
  }

  // ---- Moves -------------------------------------------------------------------------------------------------

  /** Answers a key press at once, unlike the result of a move, which can wait for its turn. */
  protected say(message: string): void { this.announcer?.announce(message, 'assertive') }

  protected commit(id: string, target: Target): void {
    if (!this.canMove(id)) return
    const move = this.createMove(id, target)
    if (!move) return
    const entry: PendingMove<Move> = { move, id, before: this.placeKey(id), optimistic: false, timer: undefined }
    // A newer move of the same item replaces the question about the older one.
    this.forget(entry.id)
    this.pending.push(entry)

    const waiting: PromiseLike<unknown>[] = []
    let handling = true
    // Not enumerable, so the owner can store or send the move as plain data.
    Object.defineProperty(move, 'waitUntil', {
      value: (promise: PromiseLike<unknown>) => {
        if (!handling) throw new Error('Call waitUntil while the move event is being handled')
        waiting.push(promise)
      },
    })
    try {
      const result = this.notify(move)
      if (typeof (result as PromiseLike<unknown> | undefined)?.then === 'function') waiting.push(result as PromiseLike<unknown>)
    } catch (error) { reportError(error) }
    handling = false

    const answered = () => {
      if (!this.pending.includes(entry)) return
      entry.timer = setTimeout(() => { this.settle(entry) }, answerTime)
      this.settle()
    }
    if (!waiting.length) { answered(); return }
    entry.optimistic = true
    this.prepare()
    this.render()
    this.announcer?.announce(this.messages().moving(this.itemTitle(id)!, this.describe(id, target)))
    // A rejection only ends the wait. The data says whether the item moved.
    void Promise.allSettled(waiting).then(answered)
  }

  private forget(id: string): void {
    this.pending = this.pending.filter(entry => {
      if (entry.id !== id) return true
      clearTimeout(entry.timer)
      return false
    })
  }

  /** Says what became of the moves whose answer is in the owner's data, and of `expired`, which got none in time. */
  private settle(expired?: PendingMove<Move>): void {
    const messages: string[] = []
    let shown = false
    for (const entry of [...this.pending]) {
      const place = this.placeKey(entry.id)
      const moved = place !== entry.before
      if (!moved && entry !== expired) continue
      // New data can arrive while the owner still waits, for example for its server.
      if (moved && entry.optimistic && entry.timer === undefined) continue
      this.forget(entry.id)
      shown ||= entry.optimistic
      if (place === undefined) continue
      const { movedTo, returned } = this.messages()
      messages.push((moved ? movedTo : returned)(this.itemTitle(entry.id)!, this.describe(entry.id)))
    }
    if (messages.length) this.announcer?.announce(messages.join(' '))
    if (shown) {
      this.prepare()
      this.render()
    }
  }

  private lift(id: string): void {
    const target = this.canMove(id) ? this.initialTarget(id) : undefined
    if (target === undefined) return
    this.menuFor = undefined
    this.drag = { id, mode: 'keyboard', target }
    this.render()
    this.say(this.messages().lifted(this.itemTitle(id)!, this.describe(id)))
  }

  private drop(): void {
    const { drag } = this
    if (!drag) return
    this.drag = undefined
    this.render()
    if (drag.target !== undefined && this.createMove(drag.id, drag.target)) this.commit(drag.id, drag.target)
    else this.say(this.messages().cancelled(this.itemTitle(drag.id) ?? ''))
  }

  protected cancel(): void {
    const { drag } = this
    if (!drag) return
    this.drag = undefined
    this.render()
    const title = this.itemTitle(drag.id)
    if (title !== undefined) this.say(this.messages().cancelled(title))
  }

  // ---- Menu --------------------------------------------------------------------------------------------------

  private get menuClass() { return `${this.block}-menu` }
  private get menuNode() { return this.root?.querySelector<HTMLElement>(`.${this.menuClass}`) ?? undefined }
  private menuItems() { return [...this.menuNode?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []] }

  private paintMenu(): void {
    const menu = this.menuNode
    const wanted = this.menuFor?.key
    if (!menu) { this.menuShown = undefined; return }
    if (wanted === this.menuShown) return
    if (this.menuShown !== undefined) {
      // Cleared first: closing it here is not the user's request.
      this.menuShown = undefined
      menu.hidePopover?.()
    }
    if (wanted === undefined) return
    this.menuShown = wanted
    const source = this.stopNode(wanted)?.querySelector<HTMLElement>('[data-schedule-part="menu"]') ?? undefined
    // The source is the anchor of the menu.
    ;(menu as { showPopover?: (options?: { source?: HTMLElement }) => void }).showPopover?.({ source })
    this.menuItems()[0]?.focus()
  }

  private closeMenu(): void {
    if (!this.menuFor) return
    // Before the items disappear, so focus is never lost in between.
    this.focusStop(this.menuFor.key, 'menu')
    this.menuFor = undefined
    this.render()
  }

  private choose(action: string): void {
    const { menuFor } = this
    if (!menuFor) return
    const target = this.chooseAction(menuFor.id, action)
    this.closeMenu()
    if (target !== undefined) this.commit(menuFor.id, target)
  }

  private menuKeydown(event: KeyboardEvent, item: HTMLElement): void {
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
      const match = this.typeahead.search(items.map(node => ({ key: node.dataset.action!, textValue: node.textContent ?? '' })), item.dataset.action, event.key)
      next = items.find(node => node.dataset.action === match)
    }
    if (!next) return
    event.preventDefault()
    next.focus()
  }

  // ---- Events ------------------------------------------------------------------------------------------------

  private click(event: MouseEvent): void {
    const { pressedMenu } = this
    this.pressedMenu = undefined
    if (!(event.target instanceof Element) || event.defaultPrevented) return
    const item = event.target.closest<HTMLElement>('[role="menuitem"]')
    if (item && this.menuNode?.contains(item)) { this.choose(item.dataset.action!); return }
    const key = this.stopOf(event.target)
    const part = this.partOf(event.target)
    const id = key === undefined ? undefined : this.stops.get(key)?.id
    if (key !== undefined && id !== undefined && part === 'handle') {
      this.last = { key, id, part }
      if (this.drag?.id === id) this.drop()
      else this.lift(id)
    } else if (key !== undefined && id !== undefined && part === 'menu') {
      this.last = { key, id, part }
      this.drag = undefined
      if (pressedMenu === key || this.menuFor?.key === key) this.closeMenu()
      else if (this.canMove(id)) {
        this.menuFor = { id, key }
        this.render()
      }
    } else this.clicked(event.target)
  }

  private keydown(event: KeyboardEvent): void {
    this.pressedMenu = undefined
    if (event.defaultPrevented || event.isComposing || !(event.target instanceof Element)) return
    const item = event.target.closest<HTMLElement>('[role="menuitem"]')
    if (item && this.menuNode?.contains(item)) { this.menuKeydown(event, item); return }
    if (event.altKey || event.ctrlKey || event.metaKey || this.drag?.mode === 'pointer') return
    const inline = inlineArrowStep(event.key, this.root!) ?? 0
    const block = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
    const press = event.key === 'Enter' || event.key === ' '
    if (this.drag) {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        this.cancel()
      } else if (press) {
        event.preventDefault()
        if (!event.repeat) this.drop()
      } else if ((inline || block) && this.drag.target !== undefined) {
        event.preventDefault()
        const target = this.step(this.drag.id, this.drag.target, { inline, block, resize: event.shiftKey })
        if (target === undefined) return
        this.drag = { ...this.drag, target }
        this.render()
        this.say(this.describe(this.drag.id, target))
      }
      return
    }
    const key = this.stopOf(event.target)
    const part = this.partOf(event.target)
    const stop = key === undefined ? undefined : this.stops.get(key)
    if (key === undefined || part === undefined || !stop || event.shiftKey) return
    if (press && part === 'handle' && stop.id !== undefined) {
      event.preventDefault()
      if (!event.repeat) this.lift(stop.id)
      return
    }
    const edge = event.key === 'Home' ? -Infinity : event.key === 'End' ? Infinity : 0
    if (!inline && !block && !edge) return
    event.preventDefault()
    this.focusStop(edge
      ? this.neighbour(key, this.lineAxis === 'inline' ? edge : 0, this.lineAxis === 'block' ? edge : 0)
      : this.neighbour(key, inline, block), part)
  }

  private pointerdown(event: PointerEvent): void {
    this.pressedMenu = this.menuShown
    this.swallowClick = false
    if (event.button !== 0 || event.defaultPrevented || this.session) return
    const key = this.stopOf(event.target)
    const part = this.partOf(event.target)
    const id = key === undefined ? undefined : this.stops.get(key)?.id
    if (!this.features.menu || key === undefined || id === undefined || part === 'menu' || !this.canMove(id)) return
    // Touch scrolls from anywhere else on the item.
    if (event.pointerType === 'touch' && part !== 'handle') return
    const origin = this.pointerOrigin(id, key, event)
    if (origin === false) return
    const end = new AbortController()
    this.session = { id, key, pointerId: event.pointerId, x: event.clientX, y: event.clientY, moving: false, origin, end }
    const listen = (type: string, listener: (event: PointerEvent) => void) =>
      document.addEventListener(type, moved => { if ((moved as PointerEvent).pointerId === event.pointerId) listener(moved as PointerEvent) }, { signal: end.signal })
    listen('pointermove', moved => this.pointermove(moved))
    listen('pointerup', () => this.pointerup())
    listen('pointercancel', () => { this.endSession(); this.cancel() })
    document.addEventListener('keydown', pressed => {
      if (pressed.key !== 'Escape' || !this.session?.moving) return
      pressed.preventDefault()
      pressed.stopPropagation()
      this.endSession()
      this.cancel()
    }, { signal: end.signal, capture: true })
  }

  private pointermove(event: PointerEvent): void {
    const { session } = this
    if (!session) return
    if (!session.moving) {
      if (Math.hypot(event.clientX - session.x, event.clientY - session.y) < dragThreshold) return
      session.moving = true
      this.menuFor = undefined
      this.drag = { id: session.id, mode: 'pointer', target: undefined }
      // The root stays in the document, while the owner may render the item under the finger again.
      try { this.root!.setPointerCapture?.(session.pointerId) } catch { /* The pointer is already gone. */ }
    }
    const target = this.pointerTarget(session.id, session.origin, event.clientX, event.clientY)
    if (this.drag?.target !== undefined && JSON.stringify(this.drag.target) === JSON.stringify(target)) return
    this.drag = { id: session.id, mode: 'pointer', target }
    this.render()
  }

  private pointerup(): void {
    const moving = this.session?.moving
    this.endSession()
    if (!moving) return
    // The click that ends a drag must not press whatever is under it.
    this.swallowClick = true
    setTimeout(() => { this.swallowClick = false }, 0)
    this.drop()
  }

  private endSession(): void {
    this.session?.end.abort()
    this.session = undefined
  }
}

/** The element of a list that is under the pointer. */
export function elementAt(elements: Iterable<HTMLElement>, x: number, y: number): HTMLElement | undefined {
  for (const element of elements) {
    const { left, right, top, bottom } = element.getBoundingClientRect()
    if (x >= left && x < right && y >= top && y < bottom) return element
  }
  return undefined
}
