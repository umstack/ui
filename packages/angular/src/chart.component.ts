import { APP_ID, ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core'
import {
  areaChartView,
  barChartView,
  calendarHeatmapView,
  comboChartView,
  donutChartView,
  heatmapView,
  lineChartView,
  smallMultiplesView,
  sparklineView,
} from '@umstack/core'
import type {
  BarChartLayout,
  CalendarHeatmapItem,
  ChartColor,
  ChartComparison,
  ChartLabels,
  ChartMarkedRange,
  ChartSeries,
  ChartTargetLine,
  ChartValue,
  ComboChartSeries,
  DayOfWeek,
  DonutChartItem,
  SmallMultiplesPanel,
} from '@umstack/core'
import { UmChartFrame, UmChartTable } from './chart-frame.js'
import { injectI18n } from './i18n.js'

export type {
  AreaChartOptions,
  BarChartLayout,
  BarChartOptions,
  CalendarHeatmapItem,
  CalendarHeatmapOptions,
  ChartAxis,
  ChartColor,
  ChartComparison,
  ChartLabels,
  ChartMarkedRange,
  ChartSeries,
  ChartSummary,
  ChartTargetLine,
  ChartValue,
  ComboChartOptions,
  ComboChartSeries,
  DonutChartItem,
  DonutChartOptions,
  HeatmapOptions,
  LineChartOptions,
  SmallMultiplesOptions,
  SmallMultiplesPanel,
  SparklineOptions,
} from '@umstack/core'

let nextGroupId = 0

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
  readonly min = input<number | undefined>(undefined)
  readonly max = input<number | undefined>(undefined)
  readonly targets = input<readonly ChartTargetLine[] | undefined>(undefined)
  readonly ranges = input<readonly ChartMarkedRange[] | undefined>(undefined)
  readonly comparison = input<ChartComparison | undefined>(undefined)
  readonly hideLegend = input(false)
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
      min: this.min,
      max: this.max,
      targets: this.targets,
      ranges: this.ranges,
      comparison: this.comparison,
      hideLegend: this.hideLegend,
    }), id, width)
}

/** Grouped, stacked, or 100%-stacked columns that compare series per category. */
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
  readonly layout = input<BarChartLayout | undefined>(undefined)
  readonly min = input<number | undefined>(undefined)
  readonly max = input<number | undefined>(undefined)
  readonly targets = input<readonly ChartTargetLine[] | undefined>(undefined)
  readonly ranges = input<readonly ChartMarkedRange[] | undefined>(undefined)
  readonly comparison = input<ChartComparison | undefined>(undefined)
  readonly hideLegend = input(false)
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
      layout: this.layout,
      min: this.min,
      max: this.max,
      targets: this.targets,
      ranges: this.ranges,
      comparison: this.comparison,
      hideLegend: this.hideLegend,
    }), id, width)
}

/** Single or stacked areas over ordered categories. */
@Component({
  selector: 'um-area-chart',
  standalone: true,
  imports: [UmChartFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<um-chart-frame [create]="create" />`,
})
export class UmAreaChart {
  readonly label = input.required<string>()
  readonly description = input<string | undefined>(undefined)
  readonly hideLabel = input(false)
  readonly locale = input<string | undefined>(undefined)
  readonly formatValue = input<((value: number) => string) | undefined>(undefined)
  readonly labels = input<Partial<ChartLabels> | undefined>(undefined)
  readonly categories = input.required<readonly string[]>()
  readonly series = input.required<readonly ChartSeries[]>()
  readonly height = input<number | undefined>(undefined)
  readonly stacked = input(false)
  readonly zeroBaseline = input(true)
  readonly min = input<number | undefined>(undefined)
  readonly max = input<number | undefined>(undefined)
  readonly targets = input<readonly ChartTargetLine[] | undefined>(undefined)
  readonly ranges = input<readonly ChartMarkedRange[] | undefined>(undefined)
  readonly comparison = input<ChartComparison | undefined>(undefined)
  readonly hideLegend = input(false)
  private readonly i18n = injectI18n()
  protected readonly create = (id: string, width?: number) =>
    areaChartView(read({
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
      stacked: this.stacked,
      zeroBaseline: this.zeroBaseline,
      min: this.min,
      max: this.max,
      targets: this.targets,
      ranges: this.ranges,
      comparison: this.comparison,
      hideLegend: this.hideLegend,
    }), id, width)
}

/** Bars and lines in one chart, with one axis by default and an optional clearly labelled second axis. */
@Component({
  selector: 'um-combo-chart',
  standalone: true,
  imports: [UmChartFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<um-chart-frame [create]="create" />`,
})
export class UmComboChart {
  readonly label = input.required<string>()
  readonly description = input<string | undefined>(undefined)
  readonly hideLabel = input(false)
  readonly locale = input<string | undefined>(undefined)
  readonly formatValue = input<((value: number) => string) | undefined>(undefined)
  readonly labels = input<Partial<ChartLabels> | undefined>(undefined)
  readonly categories = input.required<readonly string[]>()
  readonly series = input.required<readonly ComboChartSeries[]>()
  readonly height = input<number | undefined>(undefined)
  readonly barLayout = input<'grouped' | 'stacked' | undefined>(undefined)
  readonly zeroBaseline = input(true)
  readonly secondaryZeroBaseline = input(true)
  readonly primaryAxisLabel = input<string | undefined>(undefined)
  readonly secondaryAxisLabel = input<string | undefined>(undefined)
  readonly formatSecondaryValue = input<((value: number) => string) | undefined>(undefined)
  readonly min = input<number | undefined>(undefined)
  readonly max = input<number | undefined>(undefined)
  readonly secondaryMin = input<number | undefined>(undefined)
  readonly secondaryMax = input<number | undefined>(undefined)
  readonly targets = input<readonly ChartTargetLine[] | undefined>(undefined)
  readonly ranges = input<readonly ChartMarkedRange[] | undefined>(undefined)
  readonly comparison = input<ChartComparison | undefined>(undefined)
  readonly hideLegend = input(false)
  private readonly i18n = injectI18n()
  protected readonly create = (id: string, width?: number) =>
    comboChartView(read({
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
      barLayout: this.barLayout,
      zeroBaseline: this.zeroBaseline,
      secondaryZeroBaseline: this.secondaryZeroBaseline,
      primaryAxisLabel: this.primaryAxisLabel,
      secondaryAxisLabel: this.secondaryAxisLabel,
      formatSecondaryValue: this.formatSecondaryValue,
      min: this.min,
      max: this.max,
      secondaryMin: this.secondaryMin,
      secondaryMax: this.secondaryMax,
      targets: this.targets,
      ranges: this.ranges,
      comparison: this.comparison,
      hideLegend: this.hideLegend,
    }), id, width)
}

/** Several small charts sharing one value scale. */
@Component({
  selector: 'um-small-multiples',
  standalone: true,
  imports: [UmChartFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <section
      class="chart-multiples"
      [attr.aria-labelledby]="view().titleId"
      [attr.aria-describedby]="view().description ? view().descriptionId : null"
    >
      <div class="chart-caption" [attr.data-hidden]="view().hideLabel ? '' : null">
        <span class="chart-title" [id]="view().titleId">{{ view().label }}</span>
        @if (view().description) {
          <span class="chart-description" [id]="view().descriptionId">{{ view().description }}</span>
        }
      </div>
      @if (view().patterns.length) {
        <svg class="chart-defs" aria-hidden="true">
          <defs>
            @for (pattern of view().patterns; track pattern.id) {
              <pattern [attr.id]="pattern.id" [attr.width]="pattern.size" [attr.height]="pattern.size" patternUnits="userSpaceOnUse">
                <path class="chart-texture" [attr.d]="pattern.d" />
              </pattern>
            }
          </defs>
        </svg>
      }
      @if (view().legend.length) {
        <ul class="chart-legend" role="list">
          @for (item of view().legend; track item.key) {
            <li class="chart-legend-item">
              <svg class="chart-key" viewBox="0 0 16 16" aria-hidden="true">
                @for (mark of item.marks; track mark.key) {
                  <svg:path class="chart-mark" [attr.data-kind]="mark.kind" [attr.data-color]="mark.color" [attr.data-level]="mark.level ?? null" [attr.d]="mark.d" [attr.fill]="mark.fill ?? null" />
                }
              </svg>
              <span class="chart-legend-label">{{ item.label }}</span>
              @if (item.value !== undefined) {
                {{ ' ' }}<span class="chart-legend-value">{{ item.value }}</span>
              }
            </li>
          }
        </ul>
      }
      @if (view().empty) {
        <p class="chart-multiples-empty">{{ view().empty }}</p>
      } @else {
        <div class="chart-multiples-grid" [style.--chart-panel-min.px]="view().minPanelWidth">
          @for (panel of view().panels; track panel.key) {
            <um-chart-frame [create]="panel.create" />
          }
        </div>
      }
    </section>
  `,
})
export class UmSmallMultiples {
  readonly label = input.required<string>()
  readonly description = input<string | undefined>(undefined)
  readonly hideLabel = input(false)
  readonly locale = input<string | undefined>(undefined)
  readonly formatValue = input<((value: number) => string) | undefined>(undefined)
  readonly labels = input<Partial<ChartLabels> | undefined>(undefined)
  readonly type = input<'line' | 'bar' | 'area'>('line')
  readonly categories = input.required<readonly string[]>()
  readonly panels = input.required<readonly SmallMultiplesPanel[]>()
  readonly layout = input<BarChartLayout | undefined>(undefined)
  readonly stacked = input(false)
  readonly zeroBaseline = input(true)
  readonly height = input<number | undefined>(undefined)
  readonly minPanelWidth = input<number | undefined>(undefined)
  readonly min = input<number | undefined>(undefined)
  readonly max = input<number | undefined>(undefined)
  readonly targets = input<readonly ChartTargetLine[] | undefined>(undefined)
  readonly ranges = input<readonly ChartMarkedRange[] | undefined>(undefined)

  private readonly groupId = `${inject(APP_ID)}-multi-${++nextGroupId}`
  private readonly i18n = injectI18n()
  protected readonly view = computed(() => smallMultiplesView(read({
    label: this.label,
    description: this.description,
    hideLabel: this.hideLabel,
    locale: () => this.locale() ?? this.i18n().locale,
    i18n: this.i18n,
    formatValue: this.formatValue,
    labels: this.labels,
    type: this.type,
    categories: this.categories,
    panels: this.panels,
    layout: this.layout,
    stacked: this.stacked,
    zeroBaseline: this.zeroBaseline,
    height: this.height,
    minPanelWidth: this.minPanelWidth,
    min: this.min,
    max: this.max,
    targets: this.targets,
    ranges: this.ranges,
  }), this.groupId))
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
