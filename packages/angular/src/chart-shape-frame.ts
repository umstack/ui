import {
  APP_ID,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injectable,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core'
import { NgTemplateOutlet } from '@angular/common'
import {
  ChartShapeController,
  initialChartShapeState,
  isZoomed,
  zoomPercent,
} from '@umstack/core'
import type { ChartShapeState, ChartShapeView, ChartZoomViewport } from '@umstack/core'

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
      [attr.data-zoomable]="view().toolbar.zoomable ? 'true' : null"
      [attr.aria-labelledby]="view().titleId"
      [attr.aria-describedby]="view().description ? view().descriptionId : null"
    >
      <figcaption class="chart-caption" [attr.data-hidden]="view().hideLabel ? '' : null">
        <span class="chart-title" [id]="view().titleId">{{ view().label }}</span>
        @if (view().description) {
          <span class="chart-description" [id]="view().descriptionId">{{ view().description }}</span>
        }
      </figcaption>
      @if (showToolbar()) {
        <div class="chart-toolbar" role="toolbar" [attr.aria-label]="view().label">
          @if (view().toolbar.live) {
            <button
              type="button"
              class="chart-action"
              data-chart-action="toggle-pause"
              [attr.aria-pressed]="effectivePaused() ? 'true' : 'false'"
            >{{ effectivePaused() ? view().toolbar.labels.resume : view().toolbar.labels.pause }}</button>
          }
          @if (view().toolbar.zoomable) {
            <button type="button" class="chart-action" data-chart-action="zoom-in" [attr.aria-label]="view().toolbar.labels.zoomIn">+</button>
            <button type="button" class="chart-action" data-chart-action="zoom-out" [attr.aria-label]="view().toolbar.labels.zoomOut" [disabled]="!zoomed()">−</button>
            <button type="button" class="chart-action" data-chart-action="zoom-reset" [disabled]="!zoomed()">{{ view().toolbar.labels.zoomReset }}</button>
            @if (zoomed()) {
              <span class="chart-zoom-badge" aria-hidden="true">{{ zoomPct() }}%</span>
            }
          }
          @if (view().toolbar.exportable) {
            <button type="button" class="chart-action" data-chart-action="export-svg">{{ view().toolbar.labels.exportSvg }}</button>
            <button type="button" class="chart-action" data-chart-action="export-png">{{ view().toolbar.labels.exportPng }}</button>
            @if (view().table) {
              <button type="button" class="chart-action" data-chart-action="export-csv">{{ view().toolbar.labels.exportCsv }}</button>
            }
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
          role="img"
          [attr.aria-label]="view().imageLabel"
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
            <text class="chart-axis" [attr.x]="label.x" [attr.y]="label.y" [attr.text-anchor]="label.anchor">{{ label.text }}</text>
          }
          @for (label of view().shapeLabels; track label.key) {
            <text class="chart-shape-label" [attr.data-role]="label.role ?? null" [attr.x]="label.x" [attr.y]="label.y" [attr.text-anchor]="label.anchor">{{ label.text }}</text>
          }
        </svg>
        @if (view().empty) {
          <p class="chart-empty">{{ view().empty }}</p>
        }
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
      <p class="chart-live-status" role="status" aria-live="polite">{{ state().announcement }}</p>
    </figure>
  `,
})
export class UmChartShapeFrame {
  readonly create = input.required<(id: string, width?: number, zoom?: ChartZoomViewport, previousDomain?: readonly [number, number]) => ChartShapeView>()
  readonly paused = input<boolean | undefined>(undefined)
  readonly pausedChange = output<boolean>()
  readonly chartExport = output<{ format: 'svg' | 'png' | 'csv'; filename: string }>()

  private readonly id = inject(ChartShapeIdGenerator).next()
  private readonly root = viewChild.required<ElementRef<HTMLElement>>('root')
  protected readonly state = signal<ChartShapeState>(initialChartShapeState)
  private previousDomain: readonly [number, number] | undefined
  private controller: ChartShapeController | undefined

  protected readonly view = computed(() => {
    const current = this.state()
    const next = this.create()(this.id, current.width, current.zoom, this.previousDomain)
    if (next.domain) this.previousDomain = next.domain
    return next
  })
  protected readonly point = computed(() => this.view().point(this.state().index))
  protected readonly active = computed(() => this.state().active && this.view().count > 0)
  protected readonly cursorValue = computed(() => Math.min(this.state().index, this.view().lastIndex))
  protected readonly zoomed = computed(() => isZoomed(this.state().zoom))
  protected readonly zoomPct = computed(() => zoomPercent(this.state().zoom))
  protected readonly effectivePaused = computed(() => this.paused() ?? this.state().paused)
  protected readonly showToolbar = computed(() => {
    const t = this.view().toolbar
    return t.zoomable || t.exportable || t.live
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    effect(() => {
      void this.view()
      this.controller?.syncZoomController()
    })
    effect(() => {
      const nextPaused = this.paused()
      if (nextPaused !== undefined) this.controller?.syncPaused(nextPaused)
    })
    afterNextRender(() => {
      this.controller = new ChartShapeController(this.root().nativeElement, () => this.view(), {
        onStateChange: state => this.state.set(state),
        onPausedChange: paused => this.pausedChange.emit(paused),
        onExport: (format, filename) => this.chartExport.emit({ format, filename }),
      })
      const initialPaused = this.paused()
      if (initialPaused !== undefined) this.controller.syncPaused(initialPaused)
      destroyRef.onDestroy(() => {
        this.controller?.dispose()
        this.controller = undefined
      })
    })
  }
}

export function readSignals<Inputs extends Record<string, () => unknown>>(inputs: Inputs) {
  return Object.fromEntries(Object.entries(inputs).map(([name, value]) => [name, value()])) as {
    [Name in keyof Inputs]: ReturnType<Inputs[Name]>
  }
}
