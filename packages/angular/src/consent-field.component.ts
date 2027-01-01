import '@umstack/core/css/consent-field'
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
import { cls, connectConsentField, ConsentFieldState, syncConsentField } from '@umstack/core'
import type { ConsentFieldLabels, ConsentFieldOptions, ConsentRecord, ValidationBehavior } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { ConsentFieldLabels, ConsentRecord }

let nextConsentFieldId = 0

@Component({
  selector: 'um-consent-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #rootEl
      [class]="cls('consent-field', class())"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-readonly]="readOnly() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      <label [for]="id + '-input'" class="consent-field-row">
        <input
          [id]="id + '-input'"
          type="checkbox"
          [attr.name]="view().checkboxName"
          [value]="view().checkboxValue"
          class="consent-field-input"
          [checked]="view().agreed"
          [disabled]="disabled() ?? false"
          [required]="view().behavior === 'native' && view().required"
          [attr.aria-required]="view().behavior === 'aria' && view().required ? 'true' : null"
          [attr.aria-label]="view().inputLabel ?? null"
          [attr.aria-labelledby]="view().labelledBy"
          [attr.aria-describedby]="view().describedBy ?? null"
          [attr.aria-invalid]="view().error ? 'true' : null"
        />
        <span class="consent-field-body">
          <span [id]="id + '-text'" class="consent-field-text">{{ view().text }}</span>
          <span [id]="id + '-meta'" class="consent-field-meta">{{ view().versionLabel }} · SHA-256: {{ view().hash.slice(0, 12) }}…</span>
        </span>
      </label>
      @if (description()) {
        <p [id]="id + '-description'" class="consent-field-description">{{ description() }}</p>
      }
      <p [id]="id + '-error'" class="consent-field-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      <p class="consent-field-status" role="status">{{ view().status }}</p>
      <input type="hidden" class="consent-field-version" [attr.name]="view().versionName" [value]="view().version" [disabled]="!(view().agreed && !disabled())" />
      <input type="hidden" class="consent-field-hash" [attr.name]="view().hashName" [value]="view().hash" [disabled]="!(view().agreed && !disabled())" />
    </div>
  `,
})
export class UmConsentField {
  readonly text = input<string>('')
  readonly version = input<string>('')
  readonly name = input<string | undefined>(undefined)
  readonly versionName = input<string | undefined>(undefined)
  readonly hashName = input<string | undefined>(undefined)
  readonly value = input<string | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<ConsentFieldLabels> | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly consentChange = output<ConsentRecord>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly id = `um-consent-field-${++nextConsentFieldId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly tick = signal(0)
  private state: ConsentFieldState | undefined

  protected readonly view = computed(() => {
    this.tick()
    const options: ConsentFieldOptions = {
      text: this.text(),
      version: this.version(),
      name: this.name(),
      versionName: this.versionName(),
      hashName: this.hashName(),
      value: this.value(),
      required: this.required(),
      disabled: this.disabled(),
      readOnly: this.readOnly(),
      labels: this.labels(),
      i18n: this.i18n(),
      ariaLabel: this.ariaLabel(),
      ariaLabelledby: this.ariaLabelledby(),
      ariaDescribedby: this.ariaDescribedby(),
      description: this.description(),
      errorMessage: this.errorMessage(),
      validationBehavior: this.validationBehavior(),
    }
    this.state ??= new ConsentFieldState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncConsentField(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectConsentField(this.rootEl().nativeElement, this.state!, {
        onConsentChange: record => this.consentChange.emit(record),
        render: () => this.tick.update(v => v + 1),
      }))
    })
  }
}
