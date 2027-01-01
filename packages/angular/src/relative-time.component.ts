import '@umstack/core/css/relative-time'
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core'
import {
  RelativeTimeController,
  cls,
  initialRelativeTime,
  type RelativeTimeFormatOptions,
  type RelativeTimeNumeric,
  type RelativeTimeOptions,
  type RelativeTimeSnapshot,
  type RelativeTimeStyle,
  type TimestampInput,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type {
  RelativeTimeFormatOptions,
  RelativeTimeNumeric,
  RelativeTimeOptions,
  RelativeTimeSnapshot,
  RelativeTimeStyle,
  TimestampInput,
}

let nextRelativeTimeId = 0

@Component({
  selector: 'um-relative-time',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <span
      [class]="cls('relative-time-wrapper', class())"
      [attr.data-dismissed]="dismissed() ? '' : null"
      (mouseleave)="dismissed.set(false)"
    >
      <time
        class="relative-time"
        [attr.tabindex]="showTooltip() ? 0 : null"
        [attr.datetime]="snapshot().iso || null"
        [attr.title]="disableTooltip() && snapshot().valid ? snapshot().exact : null"
        [attr.aria-describedby]="showTooltip() ? tipId : null"
        [attr.data-invalid]="snapshot().valid ? null : ''"
        (keydown)="onKeyDown($event)"
        (blur)="dismissed.set(false)"
      >{{ snapshot().relative }}</time>
      @if (showTooltip()) {
        <span [id]="tipId" role="tooltip" class="relative-time-tooltip">{{ snapshot().exact }}</span>
      }
    </span>
  `,
})
export class UmRelativeTime {
  readonly value = input.required<TimestampInput>()
  readonly now = input<TimestampInput | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly styleFormat = input<RelativeTimeStyle | undefined>(undefined)
  readonly numeric = input<RelativeTimeNumeric | undefined>(undefined)
  readonly dateStyle = input<Intl.DateTimeFormatOptions['dateStyle'] | undefined>(undefined)
  readonly timeStyle = input<Intl.DateTimeFormatOptions['timeStyle'] | undefined>(undefined)
  readonly timeZone = input<string | undefined>(undefined)
  readonly exactFormat = input<Intl.DateTimeFormatOptions | undefined>(undefined)
  readonly invalidLabel = input<string | undefined>(undefined)
  readonly live = input<boolean | undefined>(true)
  readonly disableTooltip = input<boolean | undefined>(false)
  readonly class = input<string | undefined>(undefined)

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly tipId = `um-relative-time-tip-${++nextRelativeTimeId}`
  protected readonly dismissed = signal(false)
  private readonly liveSnapshot = signal<RelativeTimeSnapshot | null>(null)

  private readonly options = computed<RelativeTimeOptions>(() => ({
    value: this.value(),
    now: this.now(),
    locale: this.locale(),
    styleFormat: this.styleFormat(),
    numeric: this.numeric(),
    dateStyle: this.dateStyle(),
    timeStyle: this.timeStyle(),
    timeZone: this.timeZone(),
    exactFormat: this.exactFormat(),
    invalidLabel: this.invalidLabel(),
    live: this.live(),
    disableTooltip: this.disableTooltip(),
    i18n: this.i18n(),
  }))

  protected readonly snapshot = computed<RelativeTimeSnapshot>(() => {
    const opts = this.options()
    return this.liveSnapshot() ?? initialRelativeTime(opts.value, opts)
  })

  protected readonly showTooltip = computed(() => !this.disableTooltip() && this.snapshot().valid)
  private controller: RelativeTimeController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      untracked(() => {
        if (this.controller) {
          this.controller.sync()
          return
        }
        this.controller = new RelativeTimeController({
          getOptions: () => untracked(this.options),
          onUpdate: next => this.liveSnapshot.set(next),
        })
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }

  protected onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') this.dismissed.set(true)
  }
}
