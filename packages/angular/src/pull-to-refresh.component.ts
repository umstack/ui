import '@umstack/core/css/pull-to-refresh'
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
import { cls, PullToRefreshController } from '@umstack/core'
import type { PullToRefreshOptions, PullToRefreshState } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { PullToRefreshOptions, PullToRefreshState }

@Component({
  selector: 'um-pull-to-refresh',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div #rootEl [class]="cls('pull-to-refresh', class())">
      <div class="pull-to-refresh-content"><ng-content /></div>
    </div>
  `,
})
export class UmPullToRefresh {
  readonly threshold = input<number | undefined>(undefined)
  readonly refreshing = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly showRefreshButton = input<boolean | undefined>(undefined)
  readonly pullLabel = input<string | undefined>(undefined)
  readonly releaseLabel = input<string | undefined>(undefined)
  readonly refreshingLabel = input<string | undefined>(undefined)
  readonly completeLabel = input<string | undefined>(undefined)
  readonly refreshButtonLabel = input<string | undefined>(undefined)
  readonly failedLabel = input<string | undefined>(undefined)
  /** Runs after `(refresh)`. Return a promise to show progress until the content is new. */
  readonly refreshAction = input<PullToRefreshOptions['onRefresh']>(undefined)
  readonly disableAnimation = input<boolean | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly refresh = output<void>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLDivElement>>('rootEl')
  private readonly options = computed<PullToRefreshOptions>(() => ({
    threshold: this.threshold(),
    refreshing: this.refreshing(),
    disabled: this.disabled(),
    showRefreshButton: this.showRefreshButton(),
    pullLabel: this.pullLabel(),
    releaseLabel: this.releaseLabel(),
    refreshingLabel: this.refreshingLabel(),
    completeLabel: this.completeLabel(),
    refreshButtonLabel: this.refreshButtonLabel(),
    failedLabel: this.failedLabel(),
    disableAnimation: this.disableAnimation(),
    onRefresh: () => {
      this.refresh.emit()
      return this.refreshAction()?.()
    },
    i18n: this.i18n(),
  }))
  private controller: PullToRefreshController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) { this.controller.sync(); return }
        this.controller = new PullToRefreshController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
