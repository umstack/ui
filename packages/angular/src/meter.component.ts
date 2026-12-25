import '@umstack/core/css/meter'
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { cls, computeMeter, type MeterOptions, type MeterStatus, type MeterView, type Radius, type SemanticColor, type Size } from '@umstack/core'

export type { MeterOptions, MeterStatus, MeterView }

@Component({
  selector: 'um-meter',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      [class]="cls('meter', class())"
      [attr.data-color]="view().color"
      [attr.data-status]="view().status"
      [attr.data-size]="size() ?? 'md'"
      [attr.data-radius]="radius() ?? 'full'"
      [attr.data-disable-animation]="disableAnimation() ? '' : null"
    >
      <meter
        class="meter-native"
        [attr.min]="view().min"
        [attr.max]="view().max"
        [attr.low]="view().low ?? null"
        [attr.high]="view().high ?? null"
        [attr.optimum]="view().optimum ?? null"
        [value]="view().value"
        [attr.aria-label]="label() ?? null"
        [attr.aria-valuetext]="view().formattedValue"
      ></meter>
      @if (label() || showValue()) {
        <div class="meter-label-wrapper">
          @if (label()) {
            <span class="meter-label">{{ label() }}</span>
          }
          @if (showValue()) {
            <span class="meter-value">{{ view().formattedValue }}</span>
          }
        </div>
      }
      <div class="meter-track" aria-hidden="true">
        <div class="meter-fill" [style.--meter-value]="view().percent + '%'"></div>
      </div>
    </div>
  `,
})
export class UmMeter {
  readonly value = input.required<number>()
  readonly min = input<number | undefined>(undefined)
  readonly max = input<number | undefined>(undefined)
  readonly low = input<number | undefined>(undefined)
  readonly high = input<number | undefined>(undefined)
  readonly optimum = input<number | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly valueLabel = input<string | undefined>(undefined)
  readonly showValueLabel = input<boolean | undefined>(true)
  readonly locale = input<string | undefined>(undefined)
  readonly formatOptions = input<Intl.NumberFormatOptions | undefined>(undefined)
  readonly color = input<SemanticColor | undefined>(undefined)
  readonly size = input<Size | undefined>('md')
  readonly radius = input<Radius | undefined>('full')
  readonly disableAnimation = input<boolean | undefined>(false)
  readonly class = input<string | undefined>(undefined)

  protected readonly cls = cls
  protected readonly showValue = computed(() => this.showValueLabel() !== false)
  protected readonly view = computed(() => computeMeter({
    value: this.value(),
    min: this.min(),
    max: this.max(),
    low: this.low(),
    high: this.high(),
    optimum: this.optimum(),
    label: this.label(),
    valueLabel: this.valueLabel(),
    showValueLabel: this.showValue(),
    locale: this.locale(),
    formatOptions: this.formatOptions(),
    color: this.color(),
    size: this.size(),
    radius: this.radius(),
    disableAnimation: this.disableAnimation(),
  }))
}
