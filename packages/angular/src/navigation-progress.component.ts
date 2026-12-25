import '@umstack/core/css/navigation-progress'
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core'
import {
  cls,
  NavigationProgressController,
  type NavigationApiLike,
  type NavigationProgressOptions,
  type NavigationProgressPosition,
  type NavigationProgressSnapshot,
  type SemanticColor,
} from '@umstack/core'

export type {
  NavigationApiLike,
  NavigationProgressOptions,
  NavigationProgressPosition,
  NavigationProgressSnapshot,
}

@Component({
  selector: 'um-navigation-progress',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      role="progressbar"
      [class]="cls('navigation-progress', class())"
      [attr.aria-label]="label()"
      aria-valuemin="0"
      aria-valuemax="100"
      [attr.aria-valuenow]="snapshot().value"
      [attr.aria-hidden]="!snapshot().visible"
      [attr.data-position]="position()"
      [attr.data-color]="color()"
      [attr.data-visible]="snapshot().visible ? 'true' : null"
    >
      <div class="navigation-progress-bar" [style.--navigation-progress-scale]="snapshot().value / 100"></div>
    </div>
  `,
})
export class UmNavigationProgress {
  readonly active = input<boolean | undefined>(undefined)
  readonly value = input<number | undefined>(undefined)
  readonly useNavigationApi = input(true)
  readonly delay = input(120)
  readonly position = input<NavigationProgressPosition>('fixed')
  readonly color = input<SemanticColor>('primary')
  readonly label = input('Page loading')
  readonly navigation = input<NavigationApiLike | null | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly progressChange = output<NavigationProgressSnapshot>()

  protected readonly cls = cls
  protected readonly snapshot = signal<NavigationProgressSnapshot>({ visible: false, active: false, value: 0 })
  private controller: NavigationProgressController | undefined

  private readOptions(): NavigationProgressOptions {
    return {
      active: this.active(),
      value: this.value(),
      useNavigationApi: this.useNavigationApi(),
      delay: this.delay(),
      position: this.position(),
      color: this.color(),
      label: this.label(),
      navigation: this.navigation(),
    }
  }

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      this.controller = new NavigationProgressController(this.readOptions(), next => {
        this.snapshot.set(next)
        this.progressChange.emit(next)
      })
      this.controller.connect()
      this.snapshot.set(this.controller.snapshot)
      destroyRef.onDestroy(() => {
        this.controller?.disconnect()
        this.controller = undefined
      })
    })
    afterRenderEffect(() => {
      const opts = this.readOptions()
      untracked(() => {
        this.controller?.update(opts)
        if (this.controller) this.snapshot.set(this.controller.snapshot)
      })
    })
  }

  start(): void { this.controller?.start() }
  set(value: number): void { this.controller?.set(value) }
  done(): void { this.controller?.done() }
  reset(): void { this.controller?.reset() }
}
