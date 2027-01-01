import '@umstack/core/css/navigation-progress'
import {
  afterNextRender,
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
  NavigationProgressController,
  type NavigationApiLike,
  type NavigationProgressOptions,
  type NavigationProgressPosition,
  type NavigationProgressSnapshot,
  type SemanticColor,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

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
  template: `
    <div
      role="progressbar"
      [class]="cls('navigation-progress', class())"
      [attr.aria-label]="name()"
      aria-valuemin="0"
      aria-valuemax="100"
      [attr.aria-valuenow]="snapshot().value"
      [attr.aria-hidden]="!snapshot().visible"
      [attr.data-position]="position()"
      [attr.data-color]="color()"
      [attr.data-visible]="snapshot().visible ? 'true' : null"
    >
      <div #barEl class="navigation-progress-bar"></div>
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
  readonly label = input<string | undefined>(undefined)
  readonly navigation = input<NavigationApiLike | null | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly progressChange = output<NavigationProgressSnapshot>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly name = computed(() => this.label() ?? this.i18n().t('navigation.pageLoading', 'Page loading'))
  protected readonly snapshot = signal<NavigationProgressSnapshot>({ visible: false, active: false, value: 0 })
  private readonly barEl = viewChild.required<ElementRef<HTMLDivElement>>('barEl')
  private controller: NavigationProgressController | undefined

  private readOptions(): NavigationProgressOptions {
    return {
      active: this.active(),
      value: this.value(),
      useNavigationApi: this.useNavigationApi(),
      delay: this.delay(),
      position: this.position(),
      color: this.color(),
      label: this.name(),
      navigation: this.navigation(),
    }
  }

  constructor() {
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.style.display = 'contents'
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      this.controller = new NavigationProgressController(this.readOptions(), next => {
        this.snapshot.set(next)
        this.barEl().nativeElement.style.setProperty('--navigation-progress-scale', String(next.value / 100))
        this.progressChange.emit(next)
      })
      this.controller.connect()
      this.snapshot.set(this.controller.snapshot)
      this.barEl().nativeElement.style.setProperty('--navigation-progress-scale', String(this.controller.snapshot.value / 100))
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
    afterRenderEffect(() => {
      const val = this.snapshot().value
      untracked(() => {
        this.barEl().nativeElement.style.setProperty('--navigation-progress-scale', String(val / 100))
      })
    })
  }

  start(): void { this.controller?.start() }
  set(value: number): void { this.controller?.set(value) }
  done(): void { this.controller?.done() }
  reset(): void { this.controller?.reset() }
}
