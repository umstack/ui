import '@umstack/core/css/container-visibility'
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
  cls,
  observeContainerVisibility,
  usesCustomContainerRange,
  type ContainerBreakpoint,
  type ContainerVisibilityMode,
} from '@umstack/core'

export type { ContainerBreakpoint, ContainerVisibilityMode }

@Component({
  selector: 'um-container-visibility',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #rootEl
      [class]="cls('container-visibility', class())"
      [attr.data-above]="above() ?? null"
      [attr.data-below]="below() ?? null"
      [attr.data-mode]="mode() === 'hide' ? 'hide' : null"
      [attr.data-custom-range]="custom() ? '' : null"
      [attr.data-visible]="isVisible() ? 'true' : 'false'"
    >
      <div class="container-visibility-content" [hidden]="custom() && !isVisible()">
        <ng-content />
      </div>
    </div>
  `,
})
export class UmContainerVisibility {
  readonly above = input<ContainerBreakpoint | undefined>(undefined)
  readonly below = input<ContainerBreakpoint | undefined>(undefined)
  readonly minWidth = input<number | undefined>(undefined)
  readonly maxWidth = input<number | undefined>(undefined)
  readonly mode = input<ContainerVisibilityMode>('show')
  readonly defaultVisible = input(true)
  readonly class = input<string | undefined>(undefined)

  readonly visibilityChange = output<{ visible: boolean; width: number }>()

  protected readonly cls = cls
  protected readonly custom = computed(() =>
    usesCustomContainerRange({ minWidth: this.minWidth(), maxWidth: this.maxWidth() }),
  )
  private readonly measuredVisible = signal<boolean | undefined>(undefined)
  protected readonly isVisible = computed(() => this.measuredVisible() ?? this.defaultVisible())

  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private stop: (() => void) | undefined

  constructor() {
    afterRenderEffect(() => {
      const node = this.rootEl().nativeElement
      this.above()
      this.below()
      this.minWidth()
      this.maxWidth()
      this.mode()
      untracked(() => {
        this.stop?.()
        this.stop = observeContainerVisibility(
          node,
          () => ({
            above: this.above(),
            below: this.below(),
            minWidth: this.minWidth(),
            maxWidth: this.maxWidth(),
            mode: this.mode(),
            defaultVisible: this.defaultVisible(),
          }),
          (visible, width) => {
            this.measuredVisible.set(visible)
            this.visibilityChange.emit({ visible, width })
          },
        )
      })
    })
    inject(DestroyRef).onDestroy(() => {
      this.stop?.()
      this.stop = undefined
    })
  }
}
