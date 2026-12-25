import '@umstack/core/css/snap-row'
import { injectI18n } from './i18n.js'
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
  SnapRowController,
  cls,
  snapRowItemLabel,
  snapRowLabels,
  snapRowPositionText,
  snapRowStyle,
  type SnapRowAlign,
  type SnapRowLabels,
} from '@umstack/core'

export type { SnapRowAlign, SnapRowLabels }

@Component({
  selector: 'um-snap-row',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <section [class]="cls('snap-row', class())" [attr.aria-label]="copy().label">
      <div
        #trackEl
        class="snap-row-track"
        role="group"
        [attr.aria-label]="copy().label"
        tabindex="0"
        [attr.data-snap-align]="snapAlign()"
        [style.--snap-item-width]="trackStyle()['--snap-item-width'] ?? null"
        [style.--snap-gap]="trackStyle()['--snap-gap'] ?? null"
      >
        <ng-content />
      </div>
      <div class="snap-row-footer">
        @if (!hideControls()) {
          <div class="snap-row-controls">
            <button
              type="button"
              class="snap-row-button"
              [attr.aria-label]="copy().previous"
              [attr.aria-disabled]="activeIndex() <= 0 || total() <= 1"
              (click)="step(-1)"
            >
              <span aria-hidden="true" class="um-mirror-rtl">&#8592;</span>
            </button>
            <button
              type="button"
              class="snap-row-button"
              [attr.aria-label]="copy().next"
              [attr.aria-disabled]="activeIndex() >= total() - 1 || total() <= 1"
              (click)="step(1)"
            >
              <span aria-hidden="true" class="um-mirror-rtl">&#8594;</span>
            </button>
          </div>
        }
        <div class="snap-row-indicators">
          @for (i of indices(); track i) {
            <button
              type="button"
              class="snap-row-dot"
              [attr.aria-label]="dotLabel(i)"
              [attr.aria-current]="i === activeIndex() ? 'true' : null"
              (click)="goTo(i)"
            ></button>
          }
        </div>
        <output class="snap-row-position" aria-live="polite">{{ positionText() }}</output>
      </div>
    </section>
  `,
})
export class UmSnapRow {
  readonly label = input<string | undefined>(undefined)
  readonly itemWidth = input<number | string | undefined>(undefined)
  readonly gap = input<number | string | undefined>(undefined)
  readonly snapAlign = input<SnapRowAlign>('start')
  readonly index = input<number | undefined>(undefined)
  readonly defaultIndex = input(0)
  readonly hideControls = input(false)
  readonly labels = input<Partial<SnapRowLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly indexChange = output<number>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly copy = computed(() => snapRowLabels(this.labels(), this.label(), this.i18n()))
  protected readonly trackStyle = computed(() => snapRowStyle({ itemWidth: this.itemWidth(), gap: this.gap() }))

  private readonly currentIndex = signal(0)
  protected readonly total = signal(0)
  protected readonly activeIndex = computed(() => this.index() ?? this.currentIndex())
  protected readonly indices = computed(() => Array.from({ length: this.total() }, (_, i) => i))
  protected readonly positionText = computed(() => snapRowPositionText(this.activeIndex(), this.total(), this.copy().position))

  private readonly trackEl = viewChild.required<ElementRef<HTMLElement>>('trackEl')
  private controller: SnapRowController | undefined

  constructor() {
    afterRenderEffect(() => {
      const node = this.trackEl().nativeElement
      this.index()
      untracked(() => {
        if (!this.controller) {
          this.controller = new SnapRowController({
            getOptions: () => ({
              label: this.label(),
              itemWidth: this.itemWidth(),
              gap: this.gap(),
              snapAlign: this.snapAlign(),
              index: this.index(),
              defaultIndex: this.defaultIndex(),
              hideControls: this.hideControls(),
              labels: this.labels(),
              onIndexChange: next => this.indexChange.emit(next),
            }),
            onUpdate: state => {
              this.currentIndex.set(state.index)
              this.total.set(state.total)
            },
          })
          this.controller.connect(node)
        } else {
          this.controller.syncControlled()
          this.controller.syncCount()
        }
      })
    })
    inject(DestroyRef).onDestroy(() => {
      this.controller?.disconnect()
      this.controller = undefined
    })
  }

  protected dotLabel(i: number): string {
    return snapRowItemLabel(i, this.total(), this.copy().item)
  }

  protected step(delta: -1 | 1): void {
    this.controller?.step(delta)
  }

  protected goTo(target: number): void {
    this.controller?.goTo(target)
  }
}
