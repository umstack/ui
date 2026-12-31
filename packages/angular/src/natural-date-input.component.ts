import '@umstack/core/css/natural-date-input'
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
import { cls, connectNaturalDateInput, NaturalDateInputState, syncNaturalDateInput, xIcon } from '@umstack/core'
import { injectI18n } from './i18n.js'
import type {
  InputVariant,
  NaturalDateInputLabels,
  NaturalDateInputOptions,
  Radius,
  SemanticColor,
  Size,
  ValidationBehavior,
} from '@umstack/core'

export type { NaturalDateInputLabels }

let nextNaturalDateInputId = 0

@Component({
  selector: 'um-natural-date-input',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #rootEl
      [class]="cls('natural-date-input', class())"
      [attr.data-variant]="variant() ?? 'flat'"
      [attr.data-color]="color() ?? 'default'"
      [attr.data-size]="size() ?? 'md'"
      [attr.data-radius]="radius() ?? null"
      [attr.data-full-width]="fullWidth() !== false ? 'true' : null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <label [for]="id + '-input'" class="natural-date-input-label">{{ label() }}</label>
      }
      <div class="natural-date-input-frame">
        <input
          type="text"
          [id]="id + '-input'"
          class="natural-date-input-field"
          autocomplete="off"
          [value]="view().text"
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
        @if (view().showClear) {
          <button
            type="button"
            class="natural-date-input-clear"
            data-natural-date-clear="true"
            [attr.aria-label]="view().clearLabel"
            [disabled]="view().locked"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path [attr.d]="xIcon" />
            </svg>
          </button>
        }
      </div>
      @if (view().pending; as pending) {
        <div
          [id]="id + '-preview'"
          class="natural-date-input-preview"
          [attr.data-invalid]="pending.canAccept ? null : 'true'"
        >
          <div class="natural-date-input-preview-body">
            <span class="natural-date-input-preview-text">{{ pending.label }}</span>
            <span class="natural-date-input-preview-meta">
              <code class="natural-date-input-preview-iso">{{ pending.iso }}</code>
              <span class="natural-date-input-preview-hint">{{ pending.problem || view().hint }}</span>
            </span>
          </div>
          <button
            type="button"
            class="natural-date-input-accept"
            data-natural-date-accept="true"
            [disabled]="!pending.canAccept"
          >
            {{ view().acceptLabel }}
          </button>
        </div>
      }
      <div class="natural-date-input-helper">
        @if (description()) {
          <p [id]="id + '-description'" class="natural-date-input-description">{{ description() }}</p>
        }
        <p [id]="id + '-error'" class="natural-date-input-error" aria-live="polite" [hidden]="!view().error">
          {{ view().error }}
        </p>
      </div>
      <p class="natural-date-input-status" role="status">{{ view().status }}</p>
      <input
        type="hidden"
        class="natural-date-input-value"
        [attr.name]="name() ?? null"
        [value]="view().value"
        [disabled]="disabled() ?? false"
      />
    </div>
  `,
})
export class UmNaturalDateInput {
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly referenceDate = input<string | undefined>(undefined)
  readonly preferFuture = input<boolean | undefined>(undefined)
  readonly min = input<string | undefined>(undefined)
  readonly max = input<string | undefined>(undefined)
  readonly unavailableDates = input<readonly string[] | undefined>(undefined)
  readonly isDateUnavailable = input<((value: string) => boolean) | undefined>(undefined)
  readonly clearable = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<NaturalDateInputLabels> | undefined>(undefined)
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
  readonly color = input<SemanticColor | undefined>(undefined)
  readonly size = input<Size | undefined>(undefined)
  readonly radius = input<Radius | undefined>(undefined)
  readonly fullWidth = input<boolean | undefined>(true)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<string>()

  protected readonly cls = cls
  protected readonly xIcon = xIcon
  protected readonly id = `um-natural-date-input-${++nextNaturalDateInputId}`
  private readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: NaturalDateInputState | undefined

  protected readonly view = computed(() => {
    this.version()
    const i18n = this.i18n()
    const options: NaturalDateInputOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      locale: this.locale() ?? i18n.locale,
      i18n,
      referenceDate: this.referenceDate(),
      preferFuture: this.preferFuture(),
      min: this.min(),
      max: this.max(),
      unavailableDates: this.unavailableDates(),
      isDateUnavailable: this.isDateUnavailable(),
      clearable: this.clearable(),
      labels: this.labels(),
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
    this.state ??= new NaturalDateInputState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncNaturalDateInput(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectNaturalDateInput(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        render: () => this.version.update(version => version + 1),
      }))
    })
  }
}
