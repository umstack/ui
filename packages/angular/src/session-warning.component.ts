import '@umstack/core/css/alert-dialog'
import '@umstack/core/css/session-warning'
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  untracked,
  viewChild,
} from '@angular/core'
import { SessionWarningController } from '@umstack/core'
import type { OverlayQueue, SessionWarningOptions } from '@umstack/core'

export type { SessionWarningOptions }

@Component({
  selector: 'um-session-warning',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<div #rootEl [class]="class() ?? null" style="display: contents"></div>`,
})
export class UmSessionWarning {
  readonly open = input.required<boolean>()
  readonly remainingSeconds = input.required<number>()
  readonly totalSeconds = input<number | undefined>(undefined)
  readonly extending = input<boolean | undefined>(undefined)
  readonly title = input<string | undefined>(undefined)
  readonly description = input<string | undefined>(undefined)
  readonly staySignedInLabel = input<string | undefined>(undefined)
  readonly signOutLabel = input<string | undefined>(undefined)
  readonly formatRemaining = input<SessionWarningOptions['formatRemaining']>(undefined)
  readonly formatAnnouncement = input<SessionWarningOptions['formatAnnouncement']>(undefined)
  readonly queue = input<boolean | OverlayQueue | undefined>(undefined)
  readonly disableAnimation = input<boolean | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly extend = output<void>()
  readonly signOut = output<void>()
  readonly expire = output<void>()

  private readonly rootEl = viewChild.required<ElementRef<HTMLDivElement>>('rootEl')
  private readonly options = computed<SessionWarningOptions>(() => ({
    open: this.open(),
    remainingSeconds: this.remainingSeconds(),
    totalSeconds: this.totalSeconds(),
    extending: this.extending(),
    title: this.title(),
    description: this.description(),
    staySignedInLabel: this.staySignedInLabel(),
    signOutLabel: this.signOutLabel(),
    formatRemaining: this.formatRemaining(),
    formatAnnouncement: this.formatAnnouncement(),
    queue: this.queue(),
    disableAnimation: this.disableAnimation(),
    onExtend: () => this.extend.emit(),
    onSignOut: () => this.signOut.emit(),
    onExpire: () => this.expire.emit(),
  }))
  private controller: SessionWarningController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) { this.controller.sync(); return }
        this.controller = new SessionWarningController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
