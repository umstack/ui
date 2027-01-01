import '@umstack/core/css/status-dot'
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import {
  cls,
  resolveStatusDot,
  type Size,
  type StatusDotLive,
  type StatusDotOptions,
  type StatusDotShape,
  type StatusDotStatus,
  type StatusDotView,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { StatusDotLive, StatusDotOptions, StatusDotShape, StatusDotStatus, StatusDotView }

@Component({
  selector: 'um-status-dot',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <span
      [class]="cls('status-dot', class())"
      [attr.data-status]="view().status"
      [attr.data-tone]="view().tone"
      [attr.data-shape]="view().shape"
      [attr.data-size]="size() ?? 'md'"
      [attr.data-pulse]="view().pulse ? '' : null"
      [attr.data-disable-animation]="disableAnimation() ? '' : null"
      [attr.role]="view().role ?? null"
      [attr.aria-live]="view().ariaLive ?? null"
    >
      <span class="status-dot-indicator" aria-hidden="true"></span>
      <span class="status-dot-label"><ng-content>{{ view().label }}</ng-content></span>
    </span>
  `,
})
export class UmStatusDot {
  readonly status = input<StatusDotStatus | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly size = input<Size | undefined>('md')
  readonly pulse = input<boolean | undefined>(false)
  readonly live = input<StatusDotLive | undefined>(false)
  readonly disableAnimation = input<boolean | undefined>(false)
  readonly class = input<string | undefined>(undefined)

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly view = computed(() => resolveStatusDot({
    status: this.status(),
    label: this.label(),
    size: this.size(),
    pulse: this.pulse(),
    live: this.live(),
    disableAnimation: this.disableAnimation(),
    i18n: this.i18n(),
  }))
}
