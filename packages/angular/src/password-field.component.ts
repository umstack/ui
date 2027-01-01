import '@umstack/core/css/password-field'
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
import { cls, connectPasswordField, PasswordFieldState, syncPasswordField } from '@umstack/core'
import type {
  InputVariant,
  PasswordFieldLabels,
  PasswordFieldOptions,
  PasswordPurpose,
  PasswordRule,
  ValidationBehavior,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { PasswordFieldLabels, PasswordPurpose, PasswordRule }

let nextPasswordFieldId = 0

@Component({
  selector: 'um-password-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #rootEl
      [class]="cls('password-field', class())"
      [attr.data-variant]="variant() ?? 'flat'"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <label [for]="id + '-input'" class="password-field-label">{{ label() }}</label>
      }
      <div class="password-field-box">
        <input
          [attr.type]="view().inputType"
          [id]="id + '-input'"
          [attr.name]="name() ?? null"
          class="password-field-input"
          [attr.autocomplete]="view().autocomplete"
          autocapitalize="none"
          spellcheck="false"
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
        <button
          type="button"
          class="password-field-toggle"
          [attr.aria-controls]="id + '-input'"
          [attr.aria-label]="view().toggleLabel"
          [disabled]="disabled() ?? false"
        >
          {{ view().toggleLabel }}
        </button>
      </div>
      @if (view().rules.length > 0) {
        <ul [id]="id + '-rules'" class="password-field-rules" [attr.aria-label]="view().rulesHeading">
          @for (rule of view().rules; track rule.id) {
            <li class="password-field-rule" [attr.data-met]="rule.met ? 'true' : 'false'">
              <span class="password-field-rule-mark" aria-hidden="true">{{ rule.met ? '✓' : '•' }}</span>
              <span class="password-field-sr-only">{{ rule.stateText }}: </span>
              <span>{{ rule.label }}</span>
            </li>
          }
        </ul>
      }
      <div class="password-field-helper">
        @if (description()) {
          <p [id]="id + '-description'" class="password-field-description">{{ description() }}</p>
        }
        <p [id]="id + '-error'" class="password-field-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      </div>
      <p class="password-field-status" role="status">{{ view().status }}</p>
    </div>
  `,
})
export class UmPasswordField {
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly purpose = input<PasswordPurpose | undefined>(undefined)
  readonly autocomplete = input<string | undefined>(undefined)
  readonly rules = input<readonly PasswordRule[] | undefined>(undefined)
  readonly minLength = input<number | undefined>(undefined)
  readonly maxLength = input<number | undefined>(undefined)
  readonly labels = input<Partial<PasswordFieldLabels> | undefined>(undefined)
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
  protected readonly id = `um-password-field-${++nextPasswordFieldId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: PasswordFieldState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: PasswordFieldOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      purpose: this.purpose(),
      autocomplete: this.autocomplete(),
      rules: this.rules(),
      minLength: this.minLength(),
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
    this.state ??= new PasswordFieldState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncPasswordField(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectPasswordField(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
