import '@angular/compiler'
import {
  Component,
  createComponent,
  ElementRef,
  inject,
  provideZonelessChangeDetection,
  signal,
} from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { interactionHooksContract } from '../../core/test-support/interaction-hooks-contract.js'
import {
  injectDrag,
  injectFocusTrap,
  injectLongPress,
  injectPageDrop,
  injectPasteImage,
  injectPresence,
  injectRovingFocus,
  injectRowSelection,
  injectScrollLock,
  injectSwipe,
  injectVisualViewport,
} from '../dist/hooks.js'

class InteractionExample {
  private readonly hostRef = inject(ElementRef<HTMLElement>)
  readonly rovingEl = signal<ElementRef<HTMLElement> | undefined>(undefined)
  readonly trapEl = signal<ElementRef<HTMLElement> | undefined>(undefined)
  readonly dragEl = signal<ElementRef<HTMLButtonElement> | undefined>(undefined)
  readonly swipeEl = signal<ElementRef<HTMLElement> | undefined>(undefined)

  readonly rows = signal(['a', 'b', 'c', 'd'])
  readonly locks = signal(['c'])
  readonly trapActive = signal(false)
  readonly trapLoose = signal(false)
  readonly holdMounted = signal(true)
  readonly locked = signal(false)
  readonly longPressCount = signal(0)
  readonly dropped = signal<string[]>([])
  readonly pasted = signal<string[]>([])
  readonly open = signal(false)

  readonly selection = injectRowSelection(() => ({ keys: this.rows(), disabledKeys: this.locks() }))
  readonly viewport = injectVisualViewport()
  readonly swipe = injectSwipe(this.swipeEl, { axis: 'horizontal', threshold: 40 })
  readonly drag = injectDrag(this.dragEl, { keyboardStep: 10, label: 'Task card' })
  readonly pageDrop = injectPageDrop({
    accept: 'image/*',
    onDrop: (files) => this.dropped.set(files.map(f => f.name)),
  })
  readonly presence = injectPresence(
    this.open,
    () => this.hostRef.nativeElement.querySelector<HTMLElement>('[data-ihook="presence-box"]'),
  )

  constructor() {
    injectRovingFocus(this.rovingEl)
    injectFocusTrap(this.trapEl, () => ({
      active: this.trapActive(),
      allowOutsideFocus: this.trapLoose(),
      onEscape: () => this.trapActive.set(false),
    }))
    injectScrollLock(this.locked)
    injectLongPress(() => this.holdMounted() ? this.hostRef.nativeElement.querySelector('[data-ihook="longpress-btn"]') : null, {
      delay: 300,
      onLongPress: () => this.longPressCount.update(c => c + 1),
    })
    injectPasteImage({
      onPaste: (files) => this.pasted.set(files.map(f => f.name)),
    })
  }

  ngAfterViewInit(): void {
    const root = this.hostRef.nativeElement
    this.rovingEl.set(new ElementRef(root.querySelector<HTMLElement>('[data-ihook="roving"]')!))
    this.trapEl.set(new ElementRef(root.querySelector<HTMLElement>('[data-ihook="trap-box"]')!))
    this.dragEl.set(new ElementRef(root.querySelector<HTMLButtonElement>('[data-ihook="drag-item"]')!))
    this.swipeEl.set(new ElementRef(root.querySelector<HTMLElement>('[data-ihook="swipe-area"]')!))
  }

  toggleRow(key: string, event: MouseEvent): void {
    this.selection.toggle(key, { shiftKey: event.shiftKey })
  }

  lockRow(): void {
    this.locks.set(['b', 'c'])
  }

  shrinkRows(): void {
    this.rows.set(['a', 'd'])
  }

  toggleTrap(): void {
    this.trapActive.update(prev => !prev)
  }

  toggleTrapOption(): void {
    this.trapLoose.update(prev => !prev)
  }

  toggleHold(): void {
    this.holdMounted.update(prev => !prev)
  }

  toggleLock(): void {
    this.locked.update(prev => !prev)
  }

  togglePresence(): void {
    this.open.update(prev => !prev)
  }
}

Component({
  standalone: true,
  template: `
    <button type="button" data-ihook="row-all" (click)="selection.toggleAll()">All</button>
    <button type="button" data-ihook="row-shrink" (click)="shrinkRows()">Shrink</button>
    <button type="button" data-ihook="row-lock" (click)="lockRow()">Lock b</button>
    @for (key of rows(); track key) {
      <button type="button" [attr.data-ihook]="'row-' + key" [attr.data-flags]="(selection.isSelected(key) ? 'selected' : '') + (selection.isDisabled(key) ? 'disabled' : '')" (click)="toggleRow(key, $event)">{{ key }}</button>
    }
    <output data-ihook="row-state">{{ selection.selectAllState() }}:{{ selection.selectedCount() }}:{{ selection.selectedKeys().join(',') }}</output>

    <div data-ihook="roving">
      <button type="button" data-ihook="roving-item">One</button>
      <button type="button" data-ihook="roving-item" disabled>Two</button>
      <button type="button" data-ihook="roving-item">Three</button>
    </div>
    <button type="button" data-ihook="trap-toggle" (click)="toggleTrap()">Trap</button>
    <button type="button" data-ihook="trap-option" (click)="toggleTrapOption()">Loose</button>
    <div data-ihook="trap-box">
      <button type="button" data-ihook="trap-first">First</button>
      <button type="button" data-ihook="trap-last">Last</button>
    </div>

    <button type="button" data-ihook="lock-toggle" (click)="toggleLock()">Lock</button>
    <output data-ihook="viewport-state">{{ viewport().keyboardOpen }}:{{ viewport().keyboardInset }}</output>

    <button type="button" data-ihook="longpress-mount" (click)="toggleHold()">Mount</button>
    @if (holdMounted()) {
      <button type="button" data-ihook="longpress-btn">Hold</button>
    }
    <output data-ihook="longpress-count">{{ longPressCount() }}</output>

    <div data-ihook="swipe-area">Swipe</div>
    <output data-ihook="swipe-dir">{{ swipe.direction() ?? 'none' }}</output>

    <button type="button" data-ihook="drag-item">Task card</button>
    <output data-ihook="drag-status">{{ drag().dragging }}:{{ drag().mode ?? 'none' }}:{{ drag().delta.x }},{{ drag().delta.y }}</output>

    <output data-ihook="drop-state">{{ pageDrop.dragging() }}:{{ dropped().join(',') }}</output>
    <output data-ihook="paste-state">{{ pasted().join(',') }}</output>

    <button type="button" data-ihook="presence-toggle" (click)="togglePresence()">Toggle panel</button>
    <output data-ihook="presence-state">{{ presence.present() }}:{{ presence.state() }}</output>
    @if (presence.present()) {
      <div data-ihook="presence-box" [attr.data-state]="presence.state()">Panel</div>
    }
  `,
})(InteractionExample)

interactionHooksContract('Angular', async (host) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(InteractionExample, { environmentInjector: app.injector, hostElement: host })
  app.attachView(ref.hostView)
  return {
    async flush() {
      app.tick()
      await Promise.resolve()
      app.tick()
    },
    destroy() {
      ref.destroy()
      app.destroy()
    },
  }
})
