/** Parts of a header that keep their own press. */
const INTERACTIVE = 'button, input, select, textarea, label, summary, a[href], [contenteditable], [tabindex], [data-dialog-close]'
/** How much of the header stays on screen, so that the window can always be pulled back. */
const REACHABLE = 96
const EDGE_GAP = 16
/** Matches the layout in `modal.css` where a dialog takes the whole width. */
const FIXED_LAYOUT = '(max-width: 639px), (max-height: 479px)'

interface Point { x: number; y: number }

/** Moves a dialog by its header, or with the keys and clicks of a `[data-dialog-move]` button. */
export class DialogMover {
  private offset: Point = { x: 0, y: 0 }
  private drag: { pointerId: number; pointer: Point; origin: Point; moved: boolean } | undefined
  /** A drag that started on the button ends with a click that must not move the window again. */
  private ignoreClick = false
  private enabled = false
  private marked: HTMLElement | undefined

  constructor(private readonly dialog: HTMLDialogElement, private readonly findHeader: () => HTMLElement | undefined) {}

  get position(): Point { return { ...this.offset } }

  connect(signal: AbortSignal) {
    const { dialog } = this
    const doc = dialog.ownerDocument
    dialog.addEventListener('pointerdown', event => this.start(event), { signal })
    doc.addEventListener('pointermove', event => {
      const drag = this.drag
      if (!drag || event.pointerId !== drag.pointerId) return
      const x = event.clientX - drag.pointer.x
      const y = event.clientY - drag.pointer.y
      if (!drag.moved && Math.hypot(x, y) < 4) return
      drag.moved = true
      this.moveTo(drag.origin.x + x, drag.origin.y + y)
    }, { signal })
    const end = (event: PointerEvent) => { if (event.pointerId === this.drag?.pointerId) this.stop() }
    doc.addEventListener('pointerup', end, { signal })
    doc.addEventListener('pointercancel', end, { signal })
    dialog.addEventListener('dblclick', event => { if (this.canMove() && this.dragSource(event.target)) this.reset() }, { signal })
    dialog.addEventListener('click', event => {
      const ignore = this.ignoreClick
      this.ignoreClick = false
      if (!event.defaultPrevented && !ignore && this.canMove() && this.moveButton(event.target)) this.nextPlace()
    }, { signal })
    dialog.addEventListener('keydown', event => this.onKeyDown(event), { signal })
    doc.defaultView?.addEventListener('resize', () => {
      if ((this.offset.x !== 0 || this.offset.y !== 0) && this.canMove()) this.moveTo(this.offset.x, this.offset.y)
    }, { signal })
    signal.addEventListener('abort', () => { this.update(false); this.reset() }, { once: true })
  }

  /** Call on every owner update and when the content changes. */
  update(enabled: boolean) {
    if (!enabled && !this.enabled) return
    this.enabled = enabled
    this.dialog.toggleAttribute('data-movable', enabled)
    const header = enabled ? this.header() : undefined
    if (header !== this.marked) {
      this.marked?.removeAttribute('data-dialog-drag-handle')
      // The application may have marked a part of its own; that one stays.
      this.marked = header?.hasAttribute('data-dialog-drag-handle') ? undefined : header
      this.marked?.setAttribute('data-dialog-drag-handle', '')
    }
    if (!enabled) this.reset()
  }

  reset() {
    this.stop()
    this.offset = { x: 0, y: 0 }
    this.dialog.style.removeProperty('--dialog-x')
    this.dialog.style.removeProperty('--dialog-y')
  }

  private canMove() {
    return this.enabled && this.dialog.open && !this.dialog.ownerDocument.defaultView?.matchMedia?.(FIXED_LAYOUT).matches
  }

  private header() {
    const explicit = [...this.dialog.querySelectorAll<HTMLElement>('[data-dialog-drag-handle]')]
      .find(node => node !== this.marked && node.closest('dialog') === this.dialog)
    return explicit ?? this.findHeader()
  }

  private moveButton(target: EventTarget | null) {
    const button = target instanceof Element ? target.closest<HTMLElement>('[data-dialog-move]') : null
    return button?.closest('dialog') === this.dialog ? button : undefined
  }

  private dragSource(target: EventTarget | null) {
    if (!(target instanceof Element)) return undefined
    const button = this.moveButton(target)
    if (button) return button
    const header = this.header()
    if (!header?.contains(target)) return undefined
    const control = target.closest(INTERACTIVE)
    return control && header.contains(control) ? undefined : header
  }

  private start(event: PointerEvent) {
    this.ignoreClick = false
    if (this.drag || event.defaultPrevented || event.button !== 0 || !event.isPrimary || !this.canMove()) return
    const source = this.dragSource(event.target)
    if (!source) return
    this.drag = { pointerId: event.pointerId, pointer: { x: event.clientX, y: event.clientY }, origin: this.position, moved: false }
    this.dialog.dataset.dragging = 'true'
    // Keep the events when the pointer leaves the window. A pointer that is already gone cannot be captured.
    if (source.isConnected && event.isTrusted) source.setPointerCapture(event.pointerId)
  }

  private stop() {
    if (!this.drag) return
    this.ignoreClick = this.drag.moved
    this.drag = undefined
    delete this.dialog.dataset.dragging
  }

  private onKeyDown(event: KeyboardEvent) {
    this.ignoreClick = false
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || !this.moveButton(event.target) || !this.canMove()) return
    const step = event.shiftKey ? 48 : 16
    const { x, y } = this.offset
    // rtl: the arrows move the window in the direction printed on the key.
    if (event.key === 'ArrowLeft') this.moveTo(x - step, y)
    else if (event.key === 'ArrowRight') this.moveTo(x + step, y)
    else if (event.key === 'ArrowUp') this.moveTo(x, y - step)
    else if (event.key === 'ArrowDown') this.moveTo(x, y + step)
    else if (event.key === 'Home') this.reset()
    else return
    event.preventDefault()
  }

  /** One side, the other side, and back: the way to move the window without dragging or keys. */
  private nextPlace() {
    const view = this.dialog.ownerDocument.defaultView
    const rect = this.dialog.getBoundingClientRect()
    if (!view || rect.width === 0) return
    // rtl: window positions are physical.
    const left = Math.min(0, Math.round(EDGE_GAP - (rect.left - this.offset.x)))
    const right = Math.max(0, Math.round(view.innerWidth - EDGE_GAP - (rect.right - this.offset.x)))
    if (this.offset.x === right && right !== 0) this.reset()
    else this.moveTo(this.offset.x === left && left !== 0 ? right : left, this.offset.y)
  }

  private moveTo(x: number, y: number) {
    const view = this.dialog.ownerDocument.defaultView
    const rect = (this.header() ?? this.dialog).getBoundingClientRect()
    let next = { x: Math.round(x), y: Math.round(y) }
    if (view && rect.width > 0) {
      const { x: currentX, y: currentY } = this.offset
      const visible = Math.min(REACHABLE, rect.width)
      const clamp = (value: number, min: number, max: number) => Math.round(Math.max(min, Math.min(max, value)))
      next = {
        x: clamp(x, visible - (rect.right - currentX), view.innerWidth - visible - (rect.left - currentX)),
        y: clamp(y, -(rect.top - currentY), view.innerHeight - (rect.bottom - currentY)),
      }
    }
    this.offset = next
    this.dialog.style.setProperty('--dialog-x', `${next.x}px`)
    this.dialog.style.setProperty('--dialog-y', `${next.y}px`)
  }
}
