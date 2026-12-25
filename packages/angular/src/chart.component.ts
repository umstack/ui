import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { barChartView, calendarHeatmapView, donutChartView, heatmapView, lineChartView, sparklineView } from '@umstack/core'
import type { CalendarHeatmapItem, ChartColor, ChartLabels, ChartSeries, ChartValue, DayOfWeek, DonutChartItem } from '@umstack/core'
import { UmChartFrame, UmChartTable } from './chart-frame.js'
import { injectI18n } from './i18n.js'

export type {
  BarChartOptions,
  CalendarHeatmapItem,
  CalendarHeatmapOptions,
  ChartColor,
  ChartLabels,
  ChartSeries,
  ChartSummary,
  ChartValue,
  DonutChartItem,
  DonutChartOptions,
  HeatmapOptions,
  LineChartOptions,
  SparklineOptions,
} from '@umstack/core'

/** Read every input, inside the frame's computed view, which therefore follows all of them. */
function read<Inputs extends Record<string, () => unknown>>(inputs: Inputs) {
  return Object.fromEntries(Object.entries(inputs).map(([name, value]) => [name, value()])) as {
    [Name in keyof Inputs]: ReturnType<Inputs[Name]>
  }
}

/** Lines over ordered categories. */
@Component({
  selector: 'um-line-chart',
  standalone: true,
  imports: [UmChartFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<um-chart-frame [create]="create" />`,
})
export class UmLineChart {
  readonly label = input.required<string>()
  readonly description = input<string | undefined>(undefined)
  readonly hideLabel = input(false)
  readonly locale = input<string | undefined>(undefined)
  readonly formatValue = input<((value: number) => string) | undefined>(undefined)
  readonly labels = input<Partial<ChartLabels> | undefined>(undefined)
  readonly categories = input.required<readonly string[]>()
  readonly series = input.required<readonly ChartSeries[]>()
  readonly height = input<number | undefined>(undefined)
  readonly zeroBaseline = input(true)
  private readonly i18n = injectI18n()
  protected readonly create = (id: string, width?: number) =>
    lineChartView(read({
      label: this.label,
      description: this.description,
      hideLabel: this.hideLabel,
      locale: () => this.locale() ?? this.i18n().locale,
      i18n: this.i18n,
      formatValue: this.formatValue,
      labels: this.labels,
      categories: this.categories,
      series: this.series,
      height: this.height,
      zeroBaseline: this.zeroBaseline,
    }), id, width)
}

/** Grouped columns that compare series per category. */
@Component({
  selector: 'um-bar-chart',
  standalone: true,
  imports: [UmChartFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<um-chart-frame [create]="create" />`,
})
export class UmBarChart {
  readonly label = input.required<string>()
  readonly description = input<string | undefined>(undefined)
  readonly hideLabel = input(false)
  readonly locale = input<string | undefined>(undefined)
  readonly formatValue = input<((value: number) => string) | undefined>(undefined)
  readonly labels = input<Partial<ChartLabels> | undefined>(undefined)
  readonly categories = input.required<readonly string[]>()
  readonly series = input.required<readonly ChartSeries[]>()
  readonly height = input<number | undefined>(undefined)
  private readonly i18n = injectI18n()
  protected readonly create = (id: string, width?: number) =>
    barChartView(read({
      label: this.label,
      description: this.description,
      hideLabel: this.hideLabel,
      locale: () => this.locale() ?? this.i18n().locale,
      i18n: this.i18n,
      formatValue: this.formatValue,
      labels: this.labels,
      categories: this.categories,
      series: this.series,
      height: this.height,
    }), id, width)
}

/** Shares of a total. */
@Component({
  selector: 'um-donut-chart',
  standalone: true,
  imports: [UmChartFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<um-chart-frame [create]="create" />`,
})
export class UmDonutChart {
  readonly label = input.required<string>()
  readonly description = input<string | undefined>(undefined)
  readonly hideLabel = input(false)
  readonly locale = input<string | undefined>(undefined)
  readonly formatValue = input<((value: number) => string) | undefined>(undefined)
  readonly labels = input<Partial<ChartLabels> | undefined>(undefined)
  readonly items = input.required<readonly DonutChartItem[]>()
  readonly size = input<number | undefined>(undefined)
  readonly hideTotal = input(false)
  private readonly i18n = injectI18n()
  protected readonly create = (id: string) =>
    donutChartView(read({
      label: this.label,
      description: this.description,
      hideLabel: this.hideLabel,
      locale: () => this.locale() ?? this.i18n().locale,
      i18n: this.i18n,
      formatValue: this.formatValue,
      labels: this.labels,
      items: this.items,
      size: this.size,
      hideTotal: this.hideTotal,
    }), id)
}

/** Rows by columns colored by value, such as weekdays by hours. */
@Component({
  selector: 'um-heatmap',
  standalone: true,
  imports: [UmChartFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<um-chart-frame [create]="create" />`,
})
export class UmHeatmap {
  readonly label = input.required<string>()
  readonly description = input<string | undefined>(undefined)
  readonly hideLabel = input(false)
  readonly locale = input<string | undefined>(undefined)
  readonly formatValue = input<((value: number) => string) | undefined>(undefined)
  readonly labels = input<Partial<ChartLabels> | undefined>(undefined)
  readonly rows = input.required<readonly string[]>()
  readonly columns = input.required<readonly string[]>()
  readonly values = input.required<readonly (readonly ChartValue[])[]>()
  readonly color = input<ChartColor | undefined>(undefined)
  readonly min = input<number | undefined>(undefined)
  readonly max = input<number | undefined>(undefined)
  readonly rowHeight = input<number | undefined>(undefined)
  private readonly i18n = injectI18n()
  protected readonly create = (id: string, width?: number) =>
    heatmapView(read({
      label: this.label,
      description: this.description,
      hideLabel: this.hideLabel,
      locale: () => this.locale() ?? this.i18n().locale,
      i18n: this.i18n,
      formatValue: this.formatValue,
      labels: this.labels,
      rows: this.rows,
      columns: this.columns,
      values: this.values,
      color: this.color,
      min: this.min,
      max: this.max,
      rowHeight: this.rowHeight,
    }), id, width)
}

/** Days of a year or another period colored by value. */
@Component({
  selector: 'um-calendar-heatmap',
  standalone: true,
  imports: [UmChartFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<um-chart-frame [create]="create" />`,
})
export class UmCalendarHeatmap {
  readonly label = input.required<string>()
  readonly description = input<string | undefined>(undefined)
  readonly hideLabel = input(false)
  readonly locale = input<string | undefined>(undefined)
  readonly formatValue = input<((value: number) => string) | undefined>(undefined)
  readonly labels = input<Partial<ChartLabels> | undefined>(undefined)
  readonly items = input.required<readonly CalendarHeatmapItem[]>()
  readonly year = input<number | undefined>(undefined)
  readonly start = input<string | undefined>(undefined)
  readonly end = input<string | undefined>(undefined)
  readonly firstDayOfWeek = input<DayOfWeek | undefined>(undefined)
  readonly color = input<ChartColor | undefined>(undefined)
  readonly min = input<number | undefined>(undefined)
  readonly max = input<number | undefined>(undefined)
  readonly rowHeight = input<number | undefined>(undefined)
  private readonly i18n = injectI18n()
  protected readonly create = (id: string, width?: number) =>
    calendarHeatmapView(read({
      label: this.label,
      description: this.description,
      hideLabel: this.hideLabel,
      locale: () => this.locale() ?? this.i18n().locale,
      i18n: this.i18n,
      formatValue: this.formatValue,
      labels: this.labels,
      items: this.items,
      year: this.year,
      start: this.start,
      end: this.end,
      firstDayOfWeek: this.firstDayOfWeek,
      color: this.color,
      min: this.min,
      max: this.max,
      rowHeight: this.rowHeight,
    }), id, width)
}

/** Word-sized trend for a table cell or card. */
@Component({
  selector: 'um-sparkline',
  standalone: true,
  imports: [UmChartTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div class="sparkline">
      <svg class="sparkline-image" role="img" [attr.aria-label]="view().imageLabel" [attr.viewBox]="view().viewBox" preserveAspectRatio="none">
        @for (mark of view().marks; track mark.key) {
          <path class="chart-mark" [attr.data-kind]="mark.kind" [attr.data-color]="mark.color" [attr.d]="mark.d" />
        }
      </svg>
      @if (view().empty) {
        <span class="sparkline-empty" aria-hidden="true">{{ view().empty }}</span>
      }
      @if (view().table; as table) {
        <um-chart-table [label]="view().tableLabel" [table]="table" />
      }
    </div>
  `,
})
export class UmSparkline {
  readonly label = input.required<string>()
  readonly values = input.required<readonly ChartValue[]>()
  readonly categories = input<readonly string[] | undefined>(undefined)
  readonly variant = input<'line' | 'bar'>('line')
  readonly color = input<ChartColor | undefined>(undefined)
  readonly min = input<number | undefined>(undefined)
  readonly max = input<number | undefined>(undefined)
  readonly dataTable = input(false)
  readonly locale = input<string | undefined>(undefined)
  readonly formatValue = input<((value: number) => string) | undefined>(undefined)
  readonly labels = input<Partial<ChartLabels> | undefined>(undefined)
  private readonly i18n = injectI18n()
  protected readonly view = computed(() => sparklineView(read({
    label: this.label,
    values: this.values,
    categories: this.categories,
    variant: this.variant,
    color: this.color,
    min: this.min,
    max: this.max,
    dataTable: this.dataTable,
    locale: () => this.locale() ?? this.i18n().locale,
    i18n: this.i18n,
    formatValue: this.formatValue,
    labels: this.labels,
  })))
}
