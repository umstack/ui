import '@umstack/core/css/dropdown'
import '@umstack/core/css/gantt-chart'
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core'
import type { AfterViewChecked } from '@angular/core'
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
import { connectView } from './connect-view.js'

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
export class UmGanttChart implements AfterViewChecked {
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
  private readonly renderOnServer = connectView(this.rootEl, this.options, GanttChartController)

  ngAfterViewChecked(): void {
    this.renderOnServer()
  }
}
