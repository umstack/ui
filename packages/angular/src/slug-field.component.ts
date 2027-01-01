import '@umstack/core/css/slug-field'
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
import { cls, connectSlugField, SlugFieldState, syncSlugField } from '@umstack/core'
import type { InputVariant, SlugFieldLabels, SlugFieldOptions, ValidationBehavior } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { SlugFieldLabels }

let nextSlugFieldId = 0

@Component({
  selector: 'um-slug-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #rootEl
      [class]="cls('slug-field', class())"
      [attr.data-variant]="variant() ?? 'flat'"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <label [for]="id + '-input'" class="slug-field-label">{{ label() }}</label>
      }
      <div class="slug-field-box">
        @if (view().prefix) {
          <span [id]="id + '-prefix'" class="slug-field-prefix">{{ view().prefix }}</span>
        }
        <input
          type="text"
          [id]="id + '-input'"
          [attr.name]="name() ?? null"
          class="slug-field-input"
          autocomplete="off"
          spellcheck="false"
          [value]="view().value"
          [attr.placeholder]="placeholder() ?? null"
          [disabled]="disabled() ?? false"
          [readOnly]="readOnly() ?? false"
          [required]="view().behavior === 'native' && !!required()"
          [attr.aria-required]="view().behavior === 'aria' && required() ? 'true' : null"
          [attr.aria-label]="view().inputLabel ?? null"
          [attr.aria-labelledby]="ariaLabelledby() ?? null"
          [attr.aria-describedby]="view().describedBy ?? null"
          [attr.aria-invalid]="view().error ? 'true' : null"
        />
        @if (view().canFollowAgain) {
          <button type="button" class="slug-field-follow" [disabled]="disabled() ?? false">{{ view().followLabel }}</button>
        }
      </div>
      <div class="slug-field-helper">
        @if (description()) {
          <p [id]="id + '-description'" class="slug-field-description">{{ description() }}</p>
        }
        <p [id]="id + '-error'" class="slug-field-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      </div>
      <p class="slug-field-status" role="status">{{ view().status }}</p>
    </div>
  `,
})
export class UmSlugField {
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly source = input<string | undefined>(undefined)
  readonly prefix = input<string | undefined>(undefined)
  readonly maxLength = input<number | undefined>(undefined)
  readonly labels = input<Partial<SlugFieldLabels> | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly placeholder = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly variant = input<InputVariant | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<string>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly id = `um-slug-field-${++nextSlugFieldId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: SlugFieldState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: SlugFieldOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      source: this.source(),
      prefix: this.prefix(),
      maxLength: this.maxLength(),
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
    this.state ??= new SlugFieldState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncSlugField(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectSlugField(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
