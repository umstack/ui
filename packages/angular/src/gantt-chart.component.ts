import '@umstack/core/css/dropdown'
import '@umstack/core/css/gantt-chart'
import { isPlatformServer } from '@angular/common'
import {
  afterRenderEffect,
  type AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  PLATFORM_ID,
  Renderer2,
  untracked,
  viewChild,
} from '@angular/core'
import { cls, GanttChartController } from '@umstack/core'
import { injectI18n } from './i18n.js'
import type {
  DayOfWeek,
  GanttChartLabels,
  GanttChartOptions,
  GanttLink,
  GanttScale,
  GanttTask,
  GanttTaskChangeEvent,
} from '@umstack/core'

export { updateGanttTask } from '@umstack/core'
export type {
  GanttChartLabels,
  GanttLink,
  GanttScale,
  GanttTask,
  GanttTaskChangeEvent,
}

@Component({
  selector: 'um-gantt-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('gantt-chart', class())" [attr.aria-label]="ariaLabel() ?? label() ?? null"></section>`,
})
export class UmGanttChart implements AfterViewInit {
  readonly tasks = input<readonly GanttTask[] | undefined>(undefined)
  readonly links = input<readonly GanttLink[] | undefined>(undefined)
  readonly scale = input<GanttScale | undefined>(undefined)
  readonly defaultScale = input<GanttScale | undefined>(undefined)
  readonly today = input<string | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly firstDayOfWeek = input<DayOfWeek | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<GanttChartLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly scaleChange = output<GanttScale>()
  readonly selectTask = output<GanttTask>()
  readonly taskChange = output<GanttTaskChangeEvent>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly options = computed<GanttChartOptions>(() => ({
    tasks: this.tasks(),
    links: this.links(),
    scale: this.scale(),
    defaultScale: this.defaultScale(),
    today: this.today(),
    locale: this.locale(),
    firstDayOfWeek: this.firstDayOfWeek(),
    label: this.ariaLabel() ?? this.label(),
    readOnly: this.readOnly(),
    labels: this.labels(),
    i18n: this.i18n(),
    onScaleChange: scale => this.scaleChange.emit(scale),
    onSelectTask: task => this.selectTask.emit(task),
    onTaskChange: change => this.taskChange.emit(change),
  }))
  private controller: GanttChartController | undefined

  private readonly server = isPlatformServer(inject(PLATFORM_ID))
  private readonly renderer = inject(Renderer2)

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) {
          this.controller.sync()
          return
        }
        this.controller = new GanttChartController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }

  /** The browser gets this content in the page, and its controller takes it over. */
  ngAfterViewInit(): void {
    if (this.server) this.renderer.setProperty(this.rootEl().nativeElement, 'innerHTML', GanttChartController.html(this.options()))
  }
}
