import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { barChartView, donutChartView, lineChartView } from '@umstack/core'
import type { ChartLabels, ChartSeries, DonutChartItem } from '@umstack/core'
import { UmChartFrame } from './chart-frame.js'

export type {
  BarChartOptions,
  ChartColor,
  ChartLabels,
  ChartSeries,
  ChartSummary,
  ChartValue,
  DonutChartItem,
  DonutChartOptions,
  LineChartOptions,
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
  protected readonly create = (id: string, width?: number) =>
    lineChartView(read({
      label: this.label,
      description: this.description,
      hideLabel: this.hideLabel,
      locale: this.locale,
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
  protected readonly create = (id: string, width?: number) =>
    barChartView(read({
      label: this.label,
      description: this.description,
      hideLabel: this.hideLabel,
      locale: this.locale,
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
  protected readonly create = (id: string) =>
    donutChartView(read({
      label: this.label,
      description: this.description,
      hideLabel: this.hideLabel,
      locale: this.locale,
      formatValue: this.formatValue,
      labels: this.labels,
      items: this.items,
      size: this.size,
      hideTotal: this.hideTotal,
    }), id)
}
