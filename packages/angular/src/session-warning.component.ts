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
import { injectI18n } from './i18n.js'

export type { SessionWarningOptions }

@Component({
  selector: 'um-session-warning',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div #rootEl [class]="class() ?? null" data-session-warning-root></div>`,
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
  readonly error = input<string | undefined>(undefined)
  readonly failedLabel = input<string | undefined>(undefined)
  /** Runs after `(extend)`. Return a promise to keep the window busy until the session is extended. */
  readonly extendAction = input<SessionWarningOptions['onExtend']>(undefined)
  /** Runs after `(signOut)`. Return a promise to keep the window busy until the person is signed out. */
  readonly signOutAction = input<SessionWarningOptions['onSignOut']>(undefined)
  readonly disableAnimation = input<boolean | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly extend = output<void>()
  readonly signOut = output<void>()
  readonly expire = output<void>()

  private readonly i18n = injectI18n()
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
    error: this.error(),
    failedLabel: this.failedLabel(),
    disableAnimation: this.disableAnimation(),
    onExtend: () => {
      this.extend.emit()
      return this.extendAction()?.()
    },
    onSignOut: () => {
      this.signOut.emit()
      return this.signOutAction()?.()
    },
    onExpire: () => this.expire.emit(),
    i18n: this.i18n(),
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
