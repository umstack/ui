import '@umstack/core/css/countdown'
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core'
import {
  CountdownController,
  cls,
  initialCountdown,
  type CountdownLabels,
  type CountdownOptions,
  type CountdownParts,
  type CountdownSegment,
  type CountdownUnit,
  type CountdownVariant,
  type CountdownView,
  type SemanticColor,
  type Size,
  type TimestampInput,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type {
  CountdownLabels,
  CountdownOptions,
  CountdownParts,
  CountdownSegment,
  CountdownUnit,
  CountdownVariant,
  CountdownView,
}

@Component({
  selector: 'um-countdown',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      [class]="cls('countdown', class())"
      [attr.data-variant]="variant() ?? 'default'"
      [attr.data-size]="size() ?? null"
      [attr.data-color]="color() ?? null"
      [attr.data-urgent]="view().urgent ? '' : null"
      [attr.data-completed]="view().parts.completed ? '' : null"
      [attr.data-invalid]="view().parts.invalid ? '' : null"
    >
      <time
        class="countdown-time"
        role="timer"
        [attr.datetime]="view().isoDuration || null"
        [attr.aria-label]="view().ariaLabel"
      >
        @if (view().parts.invalid || view().parts.completed) {
          <span class="countdown-status-text">{{ view().text }}</span>
        } @else {
          @for (segment of view().segments; track segment.unit; let idx = $index) {
            @if (idx > 0 && (variant() ?? 'default') === 'default') {
              <span class="countdown-separator" aria-hidden="true">:</span>
            }
            <span class="countdown-segment" [attr.data-unit]="segment.unit">
              <span class="countdown-value">{{ segment.formatted }}</span>
              @if ((variant() ?? 'default') !== 'default') {
                <span class="countdown-unit">{{ segment.label }}</span>
              }
            </span>
          }
        }
      </time>
      <span class="countdown-live" aria-live="polite" aria-atomic="true">{{ announcement() }}</span>
    </div>
  `,
})
export class UmCountdown {
  readonly target = input.required<TimestampInput>()
  readonly now = input<TimestampInput | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly variant = input<CountdownVariant | undefined>('default')
  readonly size = input<Size | undefined>(undefined)
  readonly color = input<SemanticColor | undefined>(undefined)
  readonly showDays = input<boolean | 'auto' | undefined>('auto')
  readonly showSeconds = input<boolean | undefined>(true)
  readonly padZero = input<boolean | undefined>(true)
  readonly paused = input<boolean | undefined>(false)
  readonly urgentThresholdMs = input<number | undefined>(undefined)
  readonly labels = input<CountdownLabels | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly tick = output<CountdownParts>()
  readonly complete = output<void>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly announcement = signal('')
  private readonly liveView = signal<CountdownView | null>(null)

  private readonly options = computed<CountdownOptions>(() => ({
    target: this.target(),
    now: this.now(),
    locale: this.locale(),
    variant: this.variant(),
    size: this.size(),
    color: this.color(),
    showDays: this.showDays(),
    showSeconds: this.showSeconds(),
    padZero: this.padZero(),
    paused: this.paused(),
    urgentThresholdMs: this.urgentThresholdMs(),
    labels: this.labels(),
    i18n: this.i18n(),
    onTick: parts => this.tick.emit(parts),
    onComplete: () => this.complete.emit(),
  }))

  protected readonly view = computed<CountdownView>(() => {
    const opts = this.options()
    return this.liveView() ?? initialCountdown(opts)
  })

  private controller: CountdownController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      untracked(() => {
        if (this.controller) {
          this.controller.sync()
          return
        }
        this.controller = new CountdownController({
          getOptions: () => untracked(this.options),
          onUpdate: (next, text) => {
            this.liveView.set(next)
            this.announcement.set(text)
          },
        })
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
