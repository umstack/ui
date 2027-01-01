import '@umstack/core/css/ukrainian-name-field'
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
import { cls, connectUkrainianNameField, syncUkrainianNameField, UkrainianNameFieldState } from '@umstack/core'
import type {
  UkrainianNameFieldLabels,
  UkrainianNameFieldOptions,
  UkrainianNameValue,
  ValidationBehavior,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { UkrainianNameFieldLabels, UkrainianNameValue }

let nextUkNameId = 0

@Component({
  selector: 'um-ukrainian-name-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset
      #rootEl
      [class]="cls('uk-name-field', class())"
      [attr.aria-label]="view().groupLabel ?? null"
      [attr.aria-labelledby]="view().groupLabelledby ?? null"
      [attr.aria-describedby]="view().describedBy ?? null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-readonly]="readOnly() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <legend [id]="id + '-label'" class="uk-name-label">{{ label() }}</legend>
      }
      @if (description()) {
        <p [id]="id + '-description'" class="uk-name-description">{{ description() }}</p>
      }
      <div class="uk-name-parts">
        @for (part of view().parts; track part.key) {
          <div class="uk-name-part">
            <label [for]="part.id" class="uk-name-part-label">
              <span>{{ part.label }}</span>
              @if (part.hint) {
                <span class="uk-name-part-hint">{{ part.hint }}</span>
              }
            </label>
            <input
              [id]="part.id"
              type="text"
              [attr.name]="part.name"
              class="uk-name-input"
              [attr.data-name-part]="part.key"
              [attr.autocomplete]="part.autocomplete"
              [value]="part.value"
              [disabled]="disabled() ?? false"
              [readOnly]="readOnly() ?? false"
              [required]="view().behavior === 'native' && part.required"
              [attr.aria-required]="view().behavior === 'aria' && part.required ? 'true' : null"
              [attr.aria-invalid]="part.invalid ? 'true' : null"
              [attr.aria-describedby]="part.describedBy ?? null"
            />
          </div>
        }
      </div>
      <p [id]="id + '-error'" class="uk-name-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      <div class="uk-name-notice">
        <p class="uk-name-status" role="status">{{ view().status }}</p>
        @if (view().canUndo) {
          <button type="button" class="uk-name-undo">{{ view().undoLabel }}</button>
        }
      </div>
    </fieldset>
  `,
})
export class UmUkrainianNameField {
  readonly value = input<Partial<UkrainianNameValue> | undefined>(undefined)
  readonly defaultValue = input<Partial<UkrainianNameValue> | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly labels = input<Partial<UkrainianNameFieldLabels> | undefined>(undefined)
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

  readonly valueChange = output<UkrainianNameValue>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly id = `um-uk-name-${++nextUkNameId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: UkrainianNameFieldState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: UkrainianNameFieldOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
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
    this.state ??= new UkrainianNameFieldState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncUkrainianNameField(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectUkrainianNameField(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
