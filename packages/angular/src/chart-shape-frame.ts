import {
  APP_ID,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injectable,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core'
import { NgTemplateOutlet } from '@angular/common'
import { ChartShapeController, chartToolbar, initialChartShapeState, isPointShown } from '@umstack/core'
import type { ChartExportFormat, ChartShapeState, ChartShapeView, ChartZoomViewport, LiveChartMemory } from '@umstack/core'

@Injectable({ providedIn: 'root' })
class ChartShapeIdGenerator {
  private readonly app = inject(APP_ID)
  private count = 0
  next(): string {
    return `${this.app}-s-${++this.count}`
  }
}

/** Shared rendering of shape chart components; not part of the public API. */
@Component({
  selector: 'um-chart-shape-frame',
  standalone: true,
  imports: [NgTemplateOutlet],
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
      [attr.data-zoomable]="view().toolbar.zoomable ? '' : null"
      [attr.aria-labelledby]="view().titleId"
      [attr.aria-describedby]="view().description ? view().descriptionId : null"
    >
      <figcaption class="chart-caption" [attr.data-hidden]="view().hideLabel ? '' : null">
        <span class="chart-title" [id]="view().titleId">{{ view().label }}</span>
        @if (view().description) {
          <span class="chart-description" [id]="view().descriptionId">{{ view().description }}</span>
        }
      </figcaption>
      @if (toolbar(); as bar) {
        <div class="chart-toolbar" role="group" [attr.aria-label]="bar.name">
          @for (item of bar.actions; track item.action) {
            <button
              type="button"
              class="chart-action"
              [attr.data-chart-action]="item.action"
              [attr.aria-label]="item.label ?? null"
              [attr.aria-disabled]="item.disabled ? 'true' : null"
            >{{ item.text }}</button>
          }
          @for (text of bar.badges; track text) {
            <span class="chart-badge">{{ text }}</span>
          }
        </div>
      }
      <div class="chart-plot" dir="ltr">
        @if (view().meter; as meter) {
          <meter
            class="chart-meter-native"
            [min]="meter.min"
            [max]="meter.max"
            [value]="meter.value"
            [attr.aria-label]="meter.label"
            [attr.aria-valuetext]="meter.valueText"
          >{{ meter.valueText }}</meter>
        }
        <svg
          class="chart-image"
          [attr.role]="view().imageHidden ? null : 'img'"
          [attr.aria-label]="view().imageHidden ? null : view().imageLabel"
          [attr.aria-hidden]="view().imageHidden ? 'true' : null"
          [attr.viewBox]="view().viewBox"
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
          @if (active() && point().highlight) {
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
            <text class="chart-axis" [attr.data-role]="label.role ?? null" [attr.x]="label.x" [attr.y]="label.y" [attr.text-anchor]="label.anchor">{{ label.text }}</text>
          }
          @for (label of view().shapeLabels; track label.key) {
            <text class="chart-shape-label" [attr.data-role]="label.role ?? null" [attr.x]="label.x" [attr.y]="label.y" [attr.text-anchor]="label.anchor">{{ label.text }}</text>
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
        <input
          class="chart-cursor"
          type="range"
          form=""
          min="0"
          step="1"
          [max]="view().lastIndex"
          [value]="cursorValue()"
          [attr.tabindex]="view().explorable && view().count > 0 ? null : -1"
          [attr.aria-hidden]="view().explorable ? null : 'true'"
          [attr.aria-label]="view().exploreLabel"
          [attr.aria-valuetext]="point().valueText"
        />
        @if (active()) {
          <!-- rtl: the plot is always left to right. -->
          <div class="chart-tooltip" [attr.data-side]="point().side" [style.left]="point().left" [style.top]="point().top" aria-hidden="true">
            <span class="chart-tooltip-title">{{ point().title }}</span>
            @for (row of point().rows; track row.key) {
              <span class="chart-tooltip-row">
                @if (row.marks.length) {
                  <svg class="chart-key" viewBox="0 0 16 16" aria-hidden="true"><ng-container [ngTemplateOutlet]="paths" [ngTemplateOutletContext]="{ $implicit: row.marks }" /></svg>
                }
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
        <details class="chart-data">
          <summary class="chart-data-toggle">{{ view().tableLabel }}</summary>
          <div class="chart-data-scroll" role="group" [attr.aria-label]="table.caption" tabindex="0">
            <table class="chart-table">
              <caption>{{ table.caption }}</caption>
              <thead>
                <tr>
                  @for (column of table.columns; track $index) {
                    <th scope="col">{{ column }}</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (row of table.rows; track row.key) {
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
      }
      <p class="chart-live-status" role="status" [attr.data-failed]="state().failed ? '' : null">{{ state().announcement }}</p>
    </figure>
  `,
})
export class UmChartShapeFrame {
  readonly create = input.required<(id: string, width?: number, zoom?: ChartZoomViewport, memory?: LiveChartMemory, paused?: boolean) => ChartShapeView>()
  readonly pausedChange = output<boolean>()
  readonly chartExport = output<{ format: ChartExportFormat; filename: string }>()

  private readonly id = inject(ChartShapeIdGenerator).next()
  private readonly root = viewChild.required<ElementRef<HTMLElement>>('root')
  protected readonly state = signal<ChartShapeState>(initialChartShapeState)
  private controller: ChartShapeController | undefined

  // Reading a value moves through `state` on every pointer event; only these fields change the drawing.
  private readonly width = computed(() => this.state().width)
  private readonly zoom = computed(() => this.state().zoom)
  private readonly paused = computed(() => this.state().paused)
  protected readonly view = linkedSignal<string, ChartShapeView>({
    source: () => this.id,
    computation: (id, previous) => this.create()(id, this.width(), this.zoom(), previous?.value.memory, this.paused()),
  }).asReadonly()
  protected readonly point = computed(() => this.view().point(this.state().index))
  protected readonly active = computed(() => isPointShown(this.view(), this.state()))
  protected readonly cursorValue = computed(() => Math.min(this.state().index, this.view().lastIndex))
  protected readonly toolbar = computed(() => chartToolbar(this.view(), this.state()))

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      this.controller = new ChartShapeController(this.root().nativeElement, () => this.view(), {
        onStateChange: state => this.state.set(state),
        onPausedChange: paused => this.pausedChange.emit(paused),
        onExport: (format, filename) => this.chartExport.emit({ format, filename }),
      })
      destroyRef.onDestroy(() => {
        this.controller?.dispose()
        this.controller = undefined
      })
    })
    afterRenderEffect(() => {
      this.view()
      untracked(() => this.controller?.sync())
    })
  }
}

export function readSignals<Inputs extends Record<string, () => unknown>>(inputs: Inputs) {
  return Object.fromEntries(Object.entries(inputs).map(([name, value]) => [name, value()])) as {
    [Name in keyof Inputs]: ReturnType<Inputs[Name]>
  }
}
