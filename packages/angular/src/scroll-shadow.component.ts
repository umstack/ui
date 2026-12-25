import '@umstack/core/css/scroll-shadow'
import {
  Component,
  ChangeDetectionStrategy,
  input,
  signal,
  ElementRef,
  viewChild,
  afterNextRender,
} from '@angular/core'
import { scrollShadowState } from '@umstack/core'
import type { Orientation, Size } from '@umstack/core'

@Component({
  selector: 'um-scroll-shadow',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    style: 'display: contents',
  },
  template: `
    <div
      #container
      class="scroll-shadow"
      [attr.data-size]="size() || null"
      [attr.data-orientation]="orientation()"
      [attr.data-scroll]="scrollState() || null"
      [attr.data-hide-scrollbar]="hideScrollBar() ? '' : null"
      (scroll)="updateScroll()"
    >
      <ng-content />
    </div>
  `,
})
export class UmScrollShadow {
  readonly size = input<Size | undefined>(undefined)
  readonly orientation = input<Orientation>('vertical')
  readonly hideScrollBar = input(false)

  protected readonly scrollState = signal<string | undefined>(undefined)
  private readonly container = viewChild<ElementRef<HTMLDivElement>>('container')

  constructor() {
    afterNextRender(() => this.updateScroll())
  }

  protected updateScroll() {
    const el = this.container()?.nativeElement
    if (!el) return
    this.scrollState.set(scrollShadowState(el, this.orientation()))
  }
}
