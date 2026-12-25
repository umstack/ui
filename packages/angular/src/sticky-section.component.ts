import '@umstack/core/css/sticky-section'
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core'
import { StickySectionController, cls, stickySectionScrolls, stickySectionStyle } from '@umstack/core'

export type { StickySectionOptions } from '@umstack/core'

@Component({
  selector: 'um-sticky-section',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <section
      #sectionEl
      [class]="cls('sticky-section', class())"
      [attr.aria-label]="label() ?? null"
      [attr.data-scrollable]="scrollable() ? '' : null"
      [attr.data-bordered]="bordered() ? '' : null"
      [style.--sticky-section-max-height]="styles()['--sticky-section-max-height'] ?? null"
      [style.--sticky-scroll-margin]="styles()['--sticky-scroll-margin'] ?? null"
      [style.--sticky-header-offset]="styles()['--sticky-header-offset'] ?? null"
      [style.--sticky-footer-offset]="styles()['--sticky-footer-offset'] ?? null"
    >
      <header class="sticky-section-header">
        <ng-content select="[header]" />
      </header>
      <div class="sticky-section-body">
        <ng-content />
      </div>
      <footer class="sticky-section-footer">
        <ng-content select="[footer]" />
      </footer>
    </section>
  `,
})
export class UmStickySection {
  readonly label = input<string | undefined>(undefined)
  readonly maxHeight = input<number | string | undefined>(undefined)
  readonly scrollMargin = input<number | string | undefined>(undefined)
  readonly headerOffset = input<number | string | undefined>(undefined)
  readonly footerOffset = input<number | string | undefined>(undefined)
  readonly bordered = input(false)
  readonly class = input<string | undefined>(undefined)

  protected readonly cls = cls
  protected readonly scrollable = computed(() => stickySectionScrolls({ maxHeight: this.maxHeight() }))
  protected readonly styles = computed(() =>
    stickySectionStyle({
      maxHeight: this.maxHeight(),
      scrollMargin: this.scrollMargin(),
      headerOffset: this.headerOffset(),
      footerOffset: this.footerOffset(),
    }),
  )

  private readonly sectionEl = viewChild.required<ElementRef<HTMLElement>>('sectionEl')
  private controller: StickySectionController | undefined

  constructor() {
    afterRenderEffect(() => {
      const node = this.sectionEl().nativeElement
      untracked(() => {
        if (!this.controller) {
          this.controller = new StickySectionController()
          this.controller.connect(node)
        } else {
          this.controller.syncBarHeights()
        }
      })
    })
    inject(DestroyRef).onDestroy(() => {
      this.controller?.disconnect()
      this.controller = undefined
    })
  }
}
