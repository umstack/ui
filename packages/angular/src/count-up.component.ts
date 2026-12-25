import '@umstack/core/css/count-up'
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
  signal,
  untracked,
  viewChild,
} from '@angular/core'
import {
  CountUpController,
  cls,
  formatCountUpValue,
  type CountUpEasing,
  type CountUpFormatOptions,
  type CountUpOptions,
} from '@umstack/core'

export type { CountUpEasing, CountUpFormatOptions, CountUpOptions }

@Component({
  selector: 'um-count-up',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <span #rootEl [class]="cls('count-up', class())" [attr.data-animating]="shown().animating ? '' : null">
      @if (shown().animating) {
        <span aria-hidden="true">{{ shown().text }}</span>
        <span class="count-up-final">{{ shown().finalText }}</span>
      } @else {
        {{ shown().text }}
      }
    </span>
  `,
})
export class UmCountUp {
  readonly value = input.required<number>()
  readonly from = input<number | undefined>(undefined)
  readonly duration = input<number | undefined>(undefined)
  readonly easing = input<CountUpEasing | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly decimals = input<number | undefined>(undefined)
  readonly formatOptions = input<Intl.NumberFormatOptions | undefined>(undefined)
  readonly prefix = input<string | undefined>(undefined)
  readonly suffix = input<string | undefined>(undefined)
  readonly startOnVisible = input<boolean | undefined>(false)
  readonly disableAnimation = input<boolean | undefined>(false)
  readonly invalidLabel = input<string | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly complete = output<number>()

  protected readonly cls = cls
  private readonly frame = signal<{ text: string; animating: boolean; finalText: string } | null>(null)
  private readonly rootEl = viewChild.required<ElementRef<HTMLSpanElement>>('rootEl')

  private readonly options = computed<CountUpOptions>(() => ({
    value: this.value(),
    from: this.from(),
    duration: this.duration(),
    easing: this.easing(),
    locale: this.locale(),
    decimals: this.decimals(),
    formatOptions: this.formatOptions(),
    prefix: this.prefix(),
    suffix: this.suffix(),
    startOnVisible: this.startOnVisible(),
    disableAnimation: this.disableAnimation(),
    invalidLabel: this.invalidLabel(),
    onComplete: value => this.complete.emit(value),
  }))

  protected readonly shown = computed(() => {
    const opts = this.options()
    const finalText = formatCountUpValue(opts.value, opts)
    return this.frame() ?? { text: finalText, animating: false, finalText }
  })

  private controller: CountUpController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const el = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) {
          this.controller.sync()
          return
        }
        this.controller = new CountUpController({
          getOptions: () => untracked(this.options),
          getElement: () => el,
          onFrame: (text, animating, finalText) => this.frame.set({ text, animating, finalText }),
        })
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
