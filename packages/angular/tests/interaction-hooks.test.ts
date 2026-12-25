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
  injectPresence,
  injectRovingFocus,
} from '../dist/hooks.js'

class InteractionExample {
  private readonly hostRef = inject(ElementRef<HTMLElement>)
  readonly rovingEl = signal<ElementRef<HTMLElement> | undefined>(undefined)
  readonly trapEl = signal<ElementRef<HTMLElement> | undefined>(undefined)
  readonly dragEl = signal<ElementRef<HTMLButtonElement> | undefined>(undefined)

  readonly trapActive = signal(false)
  readonly open = signal(false)

  readonly drag = injectDrag(this.dragEl, { keyboardStep: 10, label: 'Task card' })
  readonly presence = injectPresence(
    this.open,
    () => this.hostRef.nativeElement.querySelector<HTMLElement>('[data-ihook="presence-box"]'),
  )

  constructor() {
    injectRovingFocus(this.rovingEl)
    injectFocusTrap(this.trapEl, {
      active: this.trapActive,
      onEscape: () => this.trapActive.set(false),
    })
  }

  ngAfterViewInit(): void {
    const root = this.hostRef.nativeElement
    this.rovingEl.set(new ElementRef(root.querySelector<HTMLElement>('[data-ihook="roving"]')!))
    this.trapEl.set(new ElementRef(root.querySelector<HTMLElement>('[data-ihook="trap-box"]')!))
    this.dragEl.set(new ElementRef(root.querySelector<HTMLButtonElement>('[data-ihook="drag-item"]')!))
  }

  toggleTrap(): void {
    this.trapActive.update(prev => !prev)
  }

  togglePresence(): void {
    this.open.update(prev => !prev)
  }
}

Component({
  standalone: true,
  template: `
    <div data-ihook="roving">
      <button type="button" data-ihook="roving-item">One</button>
      <button type="button" data-ihook="roving-item" disabled>Two</button>
      <button type="button" data-ihook="roving-item">Three</button>
    </div>
    <button type="button" data-ihook="trap-toggle" (click)="toggleTrap()">Trap</button>
    <div data-ihook="trap-box">
      <button type="button" data-ihook="trap-first">First</button>
      <button type="button" data-ihook="trap-last">Last</button>
    </div>
    <button type="button" data-ihook="drag-item">Task card</button>
    <output data-ihook="drag-status">{{ drag().dragging }}:{{ drag().mode ?? 'none' }}:{{ drag().delta.x }},{{ drag().delta.y }}</output>
    <button type="button" data-ihook="presence-toggle" (click)="togglePresence()">Toggle panel</button>
    <output data-ihook="presence-state">{{ presence.present() }}:{{ presence.state() }}</output>
    @if (presence.present()) {
      <div
        #presenceBox
        data-ihook="presence-box"
        [attr.data-state]="presence.state()"
        style="animation-name: um-appearance-out; animation-duration: 150ms"
      >Panel</div>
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
