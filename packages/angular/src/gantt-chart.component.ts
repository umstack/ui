import '@umstack/core/css/gantt-chart'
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
  untracked,
  viewChild,
} from '@angular/core'
import { cls, GanttChartController } from '@umstack/core'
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
export class UmGanttChart {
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
    onScaleChange: scale => this.scaleChange.emit(scale),
    onSelectTask: task => this.selectTask.emit(task),
    onTaskChange: change => this.taskChange.emit(change),
  }))
  private controller: GanttChartController | undefined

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
}
