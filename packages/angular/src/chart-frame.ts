import {
  APP_ID,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injectable,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core'
import { NgTemplateOutlet } from '@angular/common'
import { ChartController, initialChartState } from '@umstack/core'
import type { ChartState, ChartTable, ChartView } from '@umstack/core'
import '@umstack/core/css/chart'

@Injectable({ providedIn: 'root' })
class ChartIdGenerator {
  private readonly app = inject(APP_ID)
  private count = 0
  next(): string {
    return `${this.app}-${++this.count}`
  }
}

/** Native disclosure with every value; not part of the public API. */
@Component({
  selector: 'um-chart-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <details class="chart-data">
      <summary class="chart-data-toggle">{{ label() }}</summary>
      <div class="chart-data-scroll" role="group" [attr.aria-label]="table().caption" tabindex="0">
        <table class="chart-table">
          <caption>{{ table().caption }}</caption>
          <thead>
            <tr>
              @for (column of table().columns; track $index) {
                <th scope="col">{{ column }}</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (row of table().rows; track row.key) {
              <tr>
                <th scope="row">{{ row.header }}</th>
                @for (cell of row.cells; track $index) {
                  <td>{{ cell }}</td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>
    </details>
  `,
})
export class UmChartTable {
  readonly label = input.required<string>()
  readonly table = input.required<ChartTable>()
}

/** Shared rendering of the chart components; not part of the public API. */
@Component({
  selector: 'um-chart-frame',
  standalone: true,
  imports: [NgTemplateOutlet, UmChartTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <ng-template #paths let-marks>
      @for (mark of marks; track mark.key) {
        <svg:path class="chart-mark" [attr.data-kind]="mark.kind" [attr.data-color]="mark.color" [attr.data-level]="mark.level ?? null" [attr.d]="mark.d" [attr.fill]="mark.fill ?? null" />
      }
    </ng-template>
    <figure
      #root
      class="chart"
      [attr.data-type]="view().type"
      [attr.aria-labelledby]="view().titleId"
      [attr.aria-describedby]="view().description ? view().descriptionId : null"
    >
      <figcaption class="chart-caption" [attr.data-hidden]="view().hideLabel ? '' : null">
        <span class="chart-title" [id]="view().titleId">{{ view().label }}</span>
        @if (view().description) {
          <span class="chart-description" [id]="view().descriptionId">{{ view().description }}</span>
        }
      </figcaption>
      <div class="chart-plot" dir="ltr">
        <svg
          class="chart-image"
          role="img"
          [attr.aria-label]="view().imageLabel"
          [attr.viewBox]="'0 0 ' + view().width + ' ' + view().height"
          [attr.width]="view().width"
          [attr.height]="view().height"
        >
          @if (view().patterns.length) {
            <defs>
              @for (pattern of view().patterns; track pattern.id) {
                <pattern [attr.id]="pattern.id" [attr.width]="pattern.size" [attr.height]="pattern.size" patternUnits="userSpaceOnUse">
                  <path class="chart-texture" [attr.d]="pattern.d" />
                </pattern>
              }
            </defs>
          }
          @if (active()) {
            <path class="chart-highlight" [attr.d]="point().highlight" />
          }
          @for (line of view().grid; track line.key) {
            <path class="chart-grid" [attr.data-baseline]="line.baseline ? '' : null" [attr.d]="line.d" />
          }
          <ng-container [ngTemplateOutlet]="paths" [ngTemplateOutletContext]="{ $implicit: view().marks }" />
          @if (active()) {
            <ng-container [ngTemplateOutlet]="paths" [ngTemplateOutletContext]="{ $implicit: point().marks }" />
          }
          @for (label of view().axis; track label.key) {
            <text class="chart-axis" [attr.x]="label.x" [attr.y]="label.y" [attr.text-anchor]="label.anchor" [attr.data-role]="label.role ?? null">{{ label.text }}</text>
          }
        </svg>
        @if (view().empty) {
          <p class="chart-empty">{{ view().empty }}</p>
        }
        @if (!active() && view().center; as center) {
          <div class="chart-center" aria-hidden="true">
            <span class="chart-center-value">{{ center.value }}</span>
            <span class="chart-center-label">{{ center.label }}</span>
          </div>
        }
        <!-- An empty form owner keeps the control out of submission, reset, and validation. -->
        <!-- Angular updates properties before attributes, so \`max\` has to be a property to precede the value. -->
        <input
          class="chart-cursor"
          type="range"
          form=""
          min="0"
          step="1"
          [max]="view().lastIndex"
          [value]="cursorValue()"
          [attr.tabindex]="view().count > 0 ? null : -1"
          [attr.aria-label]="view().exploreLabel"
          [attr.aria-valuetext]="point().valueText"
        />
        @if (active()) {
          <!-- rtl: the plot is always left to right. -->
          <div class="chart-tooltip" [attr.data-side]="point().side" [style.left]="point().left" [style.top]="point().top" aria-hidden="true">
            <span class="chart-tooltip-title">{{ point().title }}</span>
            @for (row of point().rows; track row.key) {
              <span class="chart-tooltip-row">
                <svg class="chart-key" viewBox="0 0 16 16" aria-hidden="true"><ng-container [ngTemplateOutlet]="paths" [ngTemplateOutletContext]="{ $implicit: row.marks }" /></svg>
                <span class="chart-tooltip-value">{{ row.value }}</span>
                <span class="chart-tooltip-label">{{ row.label }}</span>
              </span>
            }
          </div>
        }
      </div>
      @if (view().legend.length) {
        <ul class="chart-legend" role="list">
          @for (item of view().legend; track item.key) {
            <li class="chart-legend-item">
              <svg class="chart-key" viewBox="0 0 16 16" aria-hidden="true"><ng-container [ngTemplateOutlet]="paths" [ngTemplateOutletContext]="{ $implicit: item.marks }" /></svg>
              <span class="chart-legend-label">{{ item.label }}</span>
              @if (item.value !== undefined) {
                {{ ' ' }}<span class="chart-legend-value">{{ item.value }}</span>
              }
            </li>
          }
        </ul>
      }
      @if (view().table; as table) {
        <um-chart-table [label]="view().tableLabel" [table]="table" />
      }
    </figure>
  `,
})
export class UmChartFrame {
  readonly create = input.required<(id: string, width?: number) => ChartView>()

  private readonly id = inject(ChartIdGenerator).next()
  private readonly root = viewChild.required<ElementRef<HTMLElement>>('root')
  private readonly state = signal<ChartState>(initialChartState)
  private readonly width = computed(() => this.state().width)
  protected readonly view = computed(() => this.create()(this.id, this.width()))
  protected readonly point = computed(() => this.view().point(this.state().index))
  protected readonly active = computed(() => this.state().active && this.view().count > 0)
  protected readonly cursorValue = computed(() => Math.min(this.state().index, this.view().lastIndex))

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      const controller = new ChartController(this.root().nativeElement, () => this.view(), state => this.state.set(state))
      destroyRef.onDestroy(() => controller.dispose())
    })
  }
}
