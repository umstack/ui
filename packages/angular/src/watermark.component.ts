import '@umstack/core/css/watermark'
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core'
import {
  buildWatermarkTile,
  cls,
  observeWatermarkProtection,
  type WatermarkOptions,
  type WatermarkTile,
} from '@umstack/core'

export type { WatermarkOptions, WatermarkTile }

@Component({
  selector: 'um-watermark',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div #hostEl [class]="cls('watermark', class())" [attr.data-full-page]="fullPage() ? '' : null">
      <div class="watermark-content"><ng-content /></div>
      @if (!tile().isEmpty) {
        <div
          #overlayEl
          class="watermark-overlay"
          aria-hidden="true"
          [attr.data-version]="version()"
          [style]="tile().styleVars"
        ></div>
      }
    </div>
  `,
})
export class UmWatermark {
  readonly text = input.required<string | readonly string[]>()
  readonly rotate = input<number | undefined>(undefined)
  readonly gap = input<readonly [number, number] | undefined>(undefined)
  readonly offset = input<readonly [number, number] | undefined>(undefined)
  readonly fontSize = input<number | undefined>(undefined)
  readonly fontWeight = input<number | string | undefined>(undefined)
  readonly fontFamily = input<string | undefined>(undefined)
  readonly color = input<string | undefined>(undefined)
  readonly opacity = input<number | undefined>(undefined)
  readonly zIndex = input<number | undefined>(undefined)
  readonly fullPage = input<boolean | undefined>(false)
  readonly protect = input<boolean | undefined>(false)
  readonly class = input<string | undefined>(undefined)

  protected readonly cls = cls
  protected readonly version = signal(0)
  private readonly hostEl = viewChild.required<ElementRef<HTMLDivElement>>('hostEl')
  private readonly overlayEl = viewChild<ElementRef<HTMLDivElement>>('overlayEl')
  private stopProtection: (() => void) | undefined

  protected readonly tile = computed(() => buildWatermarkTile({
    text: this.text(),
    rotate: this.rotate(),
    gap: this.gap(),
    offset: this.offset(),
    fontSize: this.fontSize(),
    fontWeight: this.fontWeight(),
    fontFamily: this.fontFamily(),
    color: this.color(),
    opacity: this.opacity(),
    zIndex: this.zIndex(),
    fullPage: this.fullPage(),
    protect: this.protect(),
  }))

  constructor() {
    afterRenderEffect(() => {
      const protect = this.protect()
      const empty = this.tile().isEmpty
      this.version()
      const host = this.hostEl().nativeElement
      untracked(() => {
        this.stopProtection?.()
        this.stopProtection = undefined
        if (protect && !empty) {
          this.stopProtection = observeWatermarkProtection(
            host,
            () => this.overlayEl()?.nativeElement ?? null,
            () => this.version.update(v => v + 1),
          )
        }
      })
    })
    inject(DestroyRef).onDestroy(() => this.stopProtection?.())
  }
}
