import '@umstack/core/css/range-slider'
import { ChangeDetectionStrategy, Component, computed, ElementRef, input, output, viewChild } from '@angular/core'
import type { AfterViewChecked } from '@angular/core'
import { cls, RangeSliderController } from '@umstack/core'
import type { RangeSliderLabels, RangeSliderOptions, RangeSliderValue, SemanticColor, Size } from '@umstack/core'
import { connectView } from './connect-view.js'
import { injectI18n } from './i18n.js'

export type { RangeSliderLabels, RangeSliderOptions, RangeSliderValue } from '@umstack/core'

@Component({
  selector: 'um-range-slider',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<div #rootEl [class]="cls('slider range-slider', class())"></div>`,
})
export class UmRangeSlider implements AfterViewChecked {
  readonly value = input<RangeSliderValue | undefined>(undefined)
  readonly defaultValue = input<RangeSliderValue | undefined>(undefined)
  readonly min = input<number | undefined>(undefined)
  readonly max = input<number | undefined>(undefined)
  readonly step = input<number | undefined>(undefined)
  readonly minDistance = input<number | undefined>(undefined)
  readonly startName = input<string | undefined>(undefined)
  readonly endName = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly description = input<string | undefined>(undefined)
  readonly showValue = input<boolean | undefined>(undefined)
  readonly formatOptions = input<Intl.NumberFormatOptions | undefined>(undefined)
  readonly color = input<SemanticColor | undefined>(undefined)
  readonly size = input<Size | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly labels = input<Partial<RangeSliderLabels> | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined)
  readonly ariaLabelledby = input<string | undefined>(undefined)
  readonly ariaDescribedby = input<string | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<[number, number]>()
  readonly valueCommit = output<[number, number]>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly config = computed<RangeSliderOptions>(() => ({
    value: this.value(),
    defaultValue: this.defaultValue(),
    min: this.min(),
    max: this.max(),
    step: this.step(),
    minDistance: this.minDistance(),
    startName: this.startName(),
    endName: this.endName(),
    label: this.label(),
    description: this.description(),
    showValue: this.showValue(),
    formatOptions: this.formatOptions(),
    color: this.color(),
    size: this.size(),
    disabled: this.disabled(),
    locale: this.locale(),
    labels: this.labels(),
    'aria-label': this.ariaLabel(),
    'aria-labelledby': this.ariaLabelledby(),
    'aria-describedby': this.ariaDescribedby(),
    i18n: this.i18n(),
    onValueChange: value => this.valueChange.emit(value),
    onValueCommit: value => this.valueCommit.emit(value),
  }))
  private readonly renderOnServer = connectView(this.rootEl, this.config, RangeSliderController)

  ngAfterViewChecked(): void {
    this.renderOnServer()
  }
}
