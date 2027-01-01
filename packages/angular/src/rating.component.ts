import '@umstack/core/css/rating'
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
import { cls, connectRating, RatingState, syncRating } from '@umstack/core'
import type { RatingLabels, RatingOptions, RatingVariant, ValidationBehavior } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { RatingLabels, RatingVariant }

let nextRatingId = 0

@Component({
  selector: 'um-rating',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset
      #rootEl
      [class]="cls('rating', class())"
      [attr.aria-label]="view().groupLabel ?? null"
      [attr.aria-labelledby]="view().groupLabelledby ?? null"
      [attr.aria-describedby]="view().describedBy ?? null"
      [attr.data-variant]="view().variant"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-readonly]="readOnly() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <legend [id]="id + '-label'" class="rating-label">{{ label() }}</legend>
      }
      <div class="rating-row">
        <div class="rating-items">
          @for (item of view().items; track item.value) {
            <label
              [for]="item.id"
              class="rating-item"
              [attr.data-checked]="item.checked ? 'true' : null"
              [attr.data-filled]="item.filled ? 'true' : null"
            >
              <input
                [id]="item.id"
                type="radio"
                [attr.name]="view().inputName"
                [value]="item.value"
                class="rating-input"
                [checked]="item.checked"
                [disabled]="disabled() ?? false"
                [required]="view().required"
                [attr.aria-label]="item.label"
              />
              @if (view().variant === 'star') {
                <svg class="rating-star-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path [attr.d]="starPath" [attr.fill]="item.filled ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.75" />
                </svg>
              } @else {
                <span class="rating-number" aria-hidden="true">{{ item.value }}</span>
              }
            </label>
          }
        </div>
        @if (view().canClear) {
          <button type="button" class="rating-clear" [disabled]="disabled() ?? false">{{ view().clearLabel }}</button>
        }
      </div>
      @if (description()) {
        <p [id]="id + '-description'" class="rating-description">{{ description() }}</p>
      }
      <p [id]="id + '-error'" class="rating-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      <p class="rating-status" role="status">{{ view().status }}</p>
    </fieldset>
  `,
})
export class UmRating {
  readonly value = input<number | null | undefined>(undefined)
  readonly defaultValue = input<number | null | undefined>(undefined)
  readonly max = input<number | undefined>(undefined)
  readonly variant = input<RatingVariant | undefined>(undefined)
  readonly allowClear = input<boolean | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly labels = input<Partial<RatingLabels> | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<number | null>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly starPath = 'M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9L12 2.5z'
  protected readonly id = `um-rating-${++nextRatingId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: RatingState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: RatingOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      max: this.max(),
      variant: this.variant(),
      allowClear: this.allowClear(),
      name: this.name(),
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
    this.state ??= new RatingState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncRating(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectRating(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
