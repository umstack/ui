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
    <span #rootEl [class]="cls('count-up', class())" [attr.data-animating]="animating() ? '' : null">{{ display() }}</span>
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
  protected readonly animating = signal(false)
  private readonly liveText = signal<string | null>(null)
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

  protected readonly display = computed(() => {
    const opts = this.options()
    return this.liveText() ?? formatCountUpValue(opts.value, opts)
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
          onFrame: (text, isAnimating) => {
            this.liveText.set(text)
            this.animating.set(isAnimating)
          },
        })
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
