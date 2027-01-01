import '@umstack/core/css/image-annotator'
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
  viewChild,
} from '@angular/core'
import {
  arrowHeadPoints,
  cls,
  connectImageAnnotator,
  ImageAnnotatorState,
  syncImageAnnotator,
} from '@umstack/core'
import type {
  AnnotationColorSwatch,
  AnnotationTool,
  ImageAnnotationDocument,
  ImageAnnotationItem,
  ImageAnnotatorLabels,
  ImageAnnotatorOptions,
  ImageAnnotatorVariant,
  Radius,
  ValidationBehavior,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export { annotationsToFile, normalizeImageAnnotations } from '@umstack/core'
export type { MediaExportOptions, MediaExportResult } from '@umstack/core'
export type {
  AnnotationColorSwatch,
  AnnotationTool,
  ImageAnnotationDocument,
  ImageAnnotationItem,
  ImageAnnotatorLabels,
  ImageAnnotatorVariant,
}

let nextImageAnnotatorId = 0

@Component({
  selector: 'um-image-annotator',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #rootEl
      [class]="cls('image-annotator', class())"
      role="group"
      [attr.aria-label]="view().groupLabel ?? null"
      [attr.aria-labelledby]="view().groupLabelledby ?? null"
      [attr.data-variant]="variant() ?? 'flat'"
      [attr.data-radius]="radius() ?? null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-readonly]="readOnly() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <label [id]="id + '-label'" [for]="id + '-file'" class="image-annotator-label">{{ label() }}</label>
      }
      <div class="image-annotator-toolbar">
        <div class="image-annotator-tools">
          <button type="button" class="image-annotator-button" data-action="choose" [disabled]="view().locked">
            {{ view().labels.chooseImage }}
          </button>
          @for (tool of tools; track tool) {
            <button
              type="button"
              class="image-annotator-button"
              data-action="tool"
              [attr.data-tool]="tool"
              [disabled]="view().locked"
              [attr.aria-pressed]="view().tool === tool ? 'true' : 'false'"
            >
              {{ tool === 'pen' ? view().labels.toolPen : tool === 'arrow' ? view().labels.toolArrow : tool === 'rect' ? view().labels.toolRect : view().labels.toolText }}
            </button>
          }
          <button type="button" class="image-annotator-button" data-action="add-shape" [hidden]="!view().canAddShape">
            {{ view().labels.addShape }}
          </button>
        </div>
        <div class="image-annotator-colors" role="group" [attr.aria-label]="view().labels.colorGroup">
          @for (swatch of view().colors; track swatch.value) {
            <button
              type="button"
              class="image-annotator-color"
              [attr.data-color]="swatch.value"
              [attr.aria-label]="swatch.label"
              [attr.aria-pressed]="view().color === swatch.value ? 'true' : 'false'"
              [disabled]="view().locked"
            ></button>
          }
        </div>
        <div class="image-annotator-history">
          <button type="button" class="image-annotator-button" data-action="undo" [disabled]="view().locked" [attr.aria-disabled]="view().canUndo ? null : 'true'">
            {{ view().labels.undo }}
          </button>
          <button type="button" class="image-annotator-button" data-action="redo" [disabled]="view().locked" [attr.aria-disabled]="view().canRedo ? null : 'true'">
            {{ view().labels.redo }}
          </button>
          <button type="button" class="image-annotator-button" data-action="clear" [disabled]="view().locked" [attr.aria-disabled]="view().canClear ? null : 'true'">
            {{ view().labels.clear }}
          </button>
        </div>
      </div>
      <div class="image-annotator-stage">
        <img class="image-annotator-picture" [attr.crossorigin]="view().crossOrigin ?? null" [attr.src]="view().src || null" [alt]="view().alt" draggable="false" [hidden]="!view().hasImage" />
        <svg class="image-annotator-svg" [attr.viewBox]="view().viewBox" role="img" [attr.aria-label]="view().drawingLabel">
          <g class="image-annotator-items">
            @for (item of view().items; track item.id) {
              @if (item.kind === 'path') {
                <path [attr.d]="item.path" fill="none" [attr.stroke]="item.color" [attr.stroke-width]="item.strokeWidth" stroke-linecap="round" stroke-linejoin="round" />
              } @else if (item.kind === 'arrow') {
                <g>
                  <line [attr.x1]="item.x1" [attr.y1]="item.y1" [attr.x2]="item.x2" [attr.y2]="item.y2" [attr.stroke]="item.color" [attr.stroke-width]="item.strokeWidth" stroke-linecap="round" />
                  <polygon [attr.points]="arrowHeadPoints(item.x1, item.y1, item.x2, item.y2)" [attr.fill]="item.color" />
                </g>
              } @else if (item.kind === 'rect') {
                <rect [attr.x]="item.x" [attr.y]="item.y" [attr.width]="item.width" [attr.height]="item.height" fill="none" [attr.stroke]="item.color" [attr.stroke-width]="item.strokeWidth" />
              } @else {
                <text [attr.fill]="item.color" [attr.font-size]="item.fontSize" font-weight="600">
                  @for (line of item.lines; track $index) {
                    <tspan [attr.x]="line.x" [attr.y]="line.y">{{ line.text }}</tspan>
                  }
                </text>
              }
            }
          </g>
          <path class="image-annotator-live" fill="none" [attr.stroke]="view().color" [attr.stroke-width]="view().strokeWidth" stroke-linecap="round" stroke-linejoin="round" [attr.d]="view().livePath" />
          <g class="image-annotator-live-group">
            @if (view().liveShape; as shape) {
              @if (shape.kind === 'arrow') {
                <line [attr.x1]="shape.x1" [attr.y1]="shape.y1" [attr.x2]="shape.x2" [attr.y2]="shape.y2" [attr.stroke]="view().color" [attr.stroke-width]="view().strokeWidth" stroke-dasharray="6 4" />
              } @else if (shape.kind === 'rect') {
                <rect [attr.x]="shape.x" [attr.y]="shape.y" [attr.width]="shape.width" [attr.height]="shape.height" fill="none" [attr.stroke]="view().color" [attr.stroke-width]="view().strokeWidth" stroke-dasharray="6 4" />
              }
            }
          </g>
        </svg>
        <p class="image-annotator-empty" [hidden]="view().hasImage">{{ view().labels.emptyImage }}</p>
      </div>
      <label [for]="id + '-note'" class="image-annotator-note-label">{{ view().labels.noteLabel }}</label>
      <div class="image-annotator-note-row">
        <input
          [id]="id + '-note'"
          type="text"
          class="image-annotator-note-input"
          maxlength="140"
          [attr.placeholder]="view().labels.notePlaceholder"
          [value]="view().noteText"
          [disabled]="disabled() ?? false"
          [readOnly]="readOnly() ?? false"
        />
        <button type="button" class="image-annotator-button" data-action="add-note" [disabled]="view().locked" [attr.aria-disabled]="view().canDraw ? null : 'true'">
          {{ view().labels.addNote }}
        </button>
      </div>
      <ul class="image-annotator-list" [hidden]="view().items.length === 0">
        @for (item of view().items; track item.id) {
          <li class="image-annotator-list-item">
            <button type="button" class="image-annotator-item" [attr.data-item-id]="item.id" [attr.aria-label]="view().labels.moveItem(item.label)" [disabled]="view().locked">{{ item.label }}</button>
            <button type="button" class="image-annotator-remove-item" [attr.data-item-id]="item.id" [attr.aria-label]="view().labels.removeItem(item.label)" [disabled]="view().locked">×</button>
          </li>
        }
      </ul>
      <input
        [id]="id + '-file'"
        type="file"
        class="image-annotator-file"
        [attr.data-name]="name() ?? null"
        [attr.accept]="view().accept"
        [attr.aria-label]="view().groupLabel ?? null"
        [attr.aria-labelledby]="view().groupLabelledby ?? null"
        [disabled]="disabled() ?? false"
        [required]="view().behavior === 'native' && view().inputRequired"
        [attr.aria-required]="view().behavior === 'aria' && view().inputRequired ? 'true' : null"
        [attr.aria-describedby]="view().describedBy ?? null"
        [attr.aria-invalid]="view().error ? 'true' : null"
      />
      @if (description()) {
        <p [id]="id + '-description'" class="image-annotator-description">{{ description() }}</p>
      }
      <p [id]="id + '-error'" class="image-annotator-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      <p class="image-annotator-status" role="status">{{ view().status }}</p>
    </div>
  `,
})
export class UmImageAnnotator {
  readonly value = input<ImageAnnotationDocument | null | undefined>(undefined)
  readonly defaultValue = input<ImageAnnotationDocument | null | undefined>(undefined)
  readonly src = input<string | undefined>(undefined)
  readonly alt = input<string | undefined>(undefined)
  readonly maxDimension = input<number | undefined>(undefined)
  readonly outputType = input<ImageAnnotatorOptions['outputType']>(undefined)
  readonly maxSize = input<number | undefined>(undefined)
  readonly accept = input<string | undefined>(undefined)
  readonly colors = input<readonly AnnotationColorSwatch[] | undefined>(undefined)
  readonly strokeWidth = input<number | undefined>(undefined)
  readonly labels = input<Partial<ImageAnnotatorLabels> | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly variant = input<ImageAnnotatorVariant | undefined>(undefined)
  readonly radius = input<Radius | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<ImageAnnotationDocument | null>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly tools = ['pen', 'arrow', 'rect', 'text'] as const
  protected readonly arrowHeadPoints = arrowHeadPoints
  protected readonly id = `um-image-annotator-${++nextImageAnnotatorId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: ImageAnnotatorState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: ImageAnnotatorOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      src: this.src(),
      alt: this.alt(),
      maxDimension: this.maxDimension(),
      outputType: this.outputType(),
      maxSize: this.maxSize(),
      accept: this.accept(),
      colors: this.colors(),
      strokeWidth: this.strokeWidth(),
      labels: this.labels(),
      i18n: this.i18n(),
      required: this.required(),
      disabled: this.disabled(),
      readOnly: this.readOnly(),
      label: this.label(),
      ariaLabel: this.ariaLabel(),
      ariaLabelledby: this.ariaLabelledby(),
      ariaDescribedby: this.ariaDescribedby(),
      description: this.description(),
      errorMessage: this.errorMessage(),
      validationBehavior: this.validationBehavior(),
    }
    this.state ??= new ImageAnnotatorState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncImageAnnotator(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectImageAnnotator(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
