import '@umstack/core/css/toast'
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  InjectionToken,
  input,
  output,
  signal,
  untracked,
  viewChild,
  type Provider,
} from '@angular/core'
import {
  ToastTimer,
  bindToastTimer,
  createToastQueue as createCoreToastQueue,
  openToastRegion,
  restoreToastFocus,
} from '@umstack/core'
import type {
  SemanticColor,
  ToastPlacement,
  ToastPromiseOptions,
  ToastPromiseValue,
  ToastQueue,
  ToastQueueItem,
  ToastQueueItemOptions,
  ToastQueueOptions,
  ToastQueueSnapshot,
  ToastVariant,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type {
  ToastQueue,
  ToastQueueOptions,
  ToastQueueItem,
  ToastQueueItemOptions,
  ToastQueueSnapshot,
  ToastPromiseValue,
  ToastPromiseOptions,
}

export function createToastQueue<TContent = string>(
  options?: ToastQueueOptions,
): ToastQueue<TContent> {
  return createCoreToastQueue<TContent>(options)
}

const defaultToastQueue = createToastQueue<string>()
const TOAST_QUEUE = new InjectionToken<ToastQueue<string>>('UM_TOAST_QUEUE')

export function provideToastQueue(queue: ToastQueue<string>): Provider {
  return { provide: TOAST_QUEUE, useValue: queue }
}

/** Call in an injection context. Returns the provided, ancestor UmToaster, or shared default toast queue. */
export function injectToast(queue?: ToastQueue<string>): ToastQueue<string> {
  if (queue) return queue
  return inject(TOAST_QUEUE, { optional: true }) ?? defaultToastQueue
}

@Component({
  selector: 'um-toast-region',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #regionEl
      class="toast-region"
      popover="manual"
      role="region"
      [attr.aria-label]="label() || i18n().t('toast.notifications', 'Notifications')"
      [attr.dir]="i18n().hasProvider ? i18n().direction : null"
      [attr.data-placement]="placement() || null"
      aria-live="polite"
    >
      <ng-content />
    </div>
  `,
})
export class UmToastRegion {
  readonly placement = input<ToastPlacement>()
  readonly label = input<string | undefined>(undefined)
  readonly regionEl = viewChild<ElementRef<HTMLDivElement>>('regionEl')

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      const region = this.regionEl()?.nativeElement
      if (region) destroyRef.onDestroy(openToastRegion(region))
    })
  }
  protected readonly i18n = injectI18n()
}

@Component({
  selector: 'um-toast',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #toastEl
      class="toast"
      role="alert"
      [attr.data-variant]="variant() || null"
      [attr.data-color]="color() || null"
      [attr.data-exiting]="exiting() ? 'true' : null"
      [attr.data-toast-id]="toastId() || null"
    >
      @if (icon()) {
        <span class="toast-icon" aria-hidden="true">{{ icon() }}</span>
      }
      <ng-content select="[icon]" />
      <div class="toast-body">
        @if (title()) {
          <div class="toast-title">{{ title() }}</div>
        }
        <ng-content select="[title]" />
        @if (description()) {
          <div class="toast-description">{{ description() }}</div>
        }
        <ng-content />
      </div>
      @if (action()) {
        <div class="toast-action">{{ action() }}</div>
      }
      <ng-content select="[action]" />
      @if (closeable()) {
        <button type="button" class="toast-close" [attr.aria-label]="i18n().t('toast.dismiss', 'Dismiss')" (click)="triggerClose()">
          <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" x2="6" y1="6" y2="18" />
            <line x1="6" x2="18" y1="6" y2="18" />
          </svg>
        </button>
      }
      @if (activeDuration() > 0) {
        <div #progressEl class="toast-progress" aria-hidden="true" [style.--toast-duration]="activeDuration() + 'ms'"></div>
      }
    </div>
  `,
})
export class UmToast {
  readonly title = input<string | undefined>(undefined)
  readonly description = input<string | undefined>(undefined)
  readonly icon = input<string | undefined>(undefined)
  readonly action = input<string | undefined>(undefined)
  readonly color = input<SemanticColor>()
  readonly variant = input<ToastVariant>()
  readonly closeable = input(false)
  readonly exiting = input(false)
  /** Milliseconds; 0 or omitted keeps the toast until explicitly dismissed. */
  readonly duration = input<number | undefined>(undefined)
  readonly toastId = input<string | undefined>(undefined)
  readonly timerRevision = input(0)
  readonly close = output<void>()

  private readonly toastEl = viewChild<ElementRef<HTMLDivElement>>('toastEl')
  private readonly progressEl = viewChild<ElementRef<HTMLDivElement>>('progressEl')
  protected readonly i18n = injectI18n()
  private timer: ToastTimer | null = null
  private unbindTimer: (() => void) | null = null
  private lastTimerKey = ''
  private closed = false

  protected readonly activeDuration = computed(() => {
    const raw = this.duration()
    return raw !== undefined && Number.isFinite(raw) && raw > 0 ? raw : 0
  })

  private teardownTimer(): void {
    this.unbindTimer?.()
    this.unbindTimer = null
    this.timer?.stop()
    this.timer = null
  }

  constructor() {
    const destroyRef = inject(DestroyRef)

    afterRenderEffect(() => {
      const ms = this.activeDuration()
      const revision = this.timerRevision()
      if (this.closed) return
      if (ms <= 0) {
        this.lastTimerKey = ''
        this.teardownTimer()
        return
      }
      const nextKey = `${ms}:${revision}`
      if (!this.timer) {
        const node = this.toastEl()?.nativeElement
        if (!node) return
        const timer = new ToastTimer(() => this.triggerClose())
        this.timer = timer
        this.unbindTimer = bindToastTimer(node, timer)
      }
      const restartProgress = this.lastTimerKey !== '' && this.lastTimerKey !== nextKey
      this.lastTimerKey = nextKey
      this.timer.start(ms)
      if (restartProgress) {
        const progress = this.progressEl()?.nativeElement
        if (progress) {
          progress.style.animation = 'none'
          void progress.offsetWidth
          progress.style.animation = ''
        }
      }
    })

    destroyRef.onDestroy(() => {
      this.teardownTimer()
    })
  }

  protected triggerClose(): void {
    if (this.closed) return
    this.closed = true
    this.teardownTimer()
    this.close.emit()
  }
}

@Component({
  selector: 'um-toaster',
  standalone: true,
  imports: [UmToastRegion, UmToast],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  providers: [
    {
      provide: TOAST_QUEUE,
      useFactory: () => inject(UmToaster).providedQueue,
    },
  ],
  template: `
    <ng-content />
    <um-toast-region #regionCmp [placement]="placement()" [label]="label()">
      @for (item of snapshot().visible; track item.id; let idx = $index) {
        <um-toast
          [toastId]="item.id"
          [timerRevision]="item.timerRevision"
          [title]="item.title"
          [description]="item.description"
          [icon]="item.icon"
          [action]="item.action"
          [color]="item.color"
          [variant]="item.variant"
          [closeable]="item.closeable"
          [duration]="item.duration"
          (close)="dismissToast(item.id, idx)"
        />
      }
    </um-toast-region>
  `,
})
export class UmToaster {
  readonly queue = input<ToastQueue<string> | undefined>(undefined)
  readonly placement = input<ToastPlacement | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)

  private readonly parentQueue = inject(TOAST_QUEUE, { optional: true, skipSelf: true })
  private readonly regionCmp = viewChild<UmToastRegion>('regionCmp')

  protected readonly activeQueue = computed(() => this.queue() ?? this.parentQueue ?? defaultToastQueue)
  protected readonly snapshot = signal<ToastQueueSnapshot<string>>(defaultToastQueue.getServerSnapshot())

  private previousFocus: HTMLElement | null = null
  private focusedToast: { id: string; index: number } | null = null
  private pendingFocus: { index: number } | null = null

  readonly providedQueue: ToastQueue<string> = {
    add: (opts) => untracked(this.activeQueue).add(opts),
    update: (id, patch) => untracked(this.activeQueue).update(id, patch),
    dismiss: (id) => untracked(this.activeQueue).dismiss(id),
    clear: () => untracked(this.activeQueue).clear(),
    promise: (target, opts) => untracked(this.activeQueue).promise(target, opts),
    subscribe: (listener) => untracked(this.activeQueue).subscribe(listener),
    getSnapshot: () => untracked(this.activeQueue).getSnapshot(),
    getServerSnapshot: () => untracked(this.activeQueue).getServerSnapshot(),
  }

  constructor() {
    const destroyRef = inject(DestroyRef)

    afterRenderEffect((onCleanup) => {
      const currentQueue = this.activeQueue()
      this.snapshot.set(currentQueue.getSnapshot())
      const stop = currentQueue.subscribe(() => {
        this.snapshot.set(currentQueue.getSnapshot())
      })
      onCleanup(stop)
    })

    afterNextRender(() => {
      const region = this.regionCmp()?.regionEl()?.nativeElement
      if (!region) return

      const onFocusIn = (event: FocusEvent) => {
        if (event.relatedTarget instanceof HTMLElement && !region.contains(event.relatedTarget)) {
          this.previousFocus = event.relatedTarget
        }
        const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-toast-id]') : null
        const id = target?.dataset.toastId
        if (id) {
          const index = untracked(this.snapshot).visible.findIndex((item) => item.id === id)
          this.focusedToast = { id, index: Math.max(0, index) }
        }
      }

      const onFocusOut = (event: FocusEvent) => {
        if (event.relatedTarget instanceof Node && !region.contains(event.relatedTarget)) {
          this.focusedToast = null
        }
      }

      region.addEventListener('focusin', onFocusIn)
      region.addEventListener('focusout', onFocusOut)
      destroyRef.onDestroy(() => {
        region.removeEventListener('focusin', onFocusIn)
        region.removeEventListener('focusout', onFocusOut)
      })
    })

    afterRenderEffect(() => {
      const visible = this.snapshot().visible
      const focused = this.focusedToast
      const focusedRemoved = focused !== null && !visible.some((item) => item.id === focused.id)
      const pending = this.pendingFocus
      if (!pending && !focusedRemoved) return

      const targetIndex = pending ? pending.index : focused!.index
      this.pendingFocus = null
      this.focusedToast = null

      restoreToastFocus(this.regionCmp()?.regionEl()?.nativeElement, targetIndex, this.previousFocus)
    })
  }

  protected dismissToast(id: string, index: number): void {
    const region = this.regionCmp()?.regionEl()?.nativeElement
    if (region) {
      const toastNode = Array.from(region.querySelectorAll<HTMLElement>('[data-toast-id]'))
        .find((node) => node.dataset.toastId === id)
      if (toastNode?.contains(document.activeElement)) {
        this.pendingFocus = { index }
      }
    }
    untracked(this.activeQueue).dismiss(id)
  }
}
