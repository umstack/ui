import '@umstack/core/css/input'
import '@umstack/core/css/masked-input'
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
import { cls, InputMaskController, maskedInputView } from '@umstack/core'
import type {
  InputMaskSource,
  InputMaskValue,
  InputVariant,
  LabelPlacement,
  MaskedInputOptions,
  MaskedInputView,
  Radius,
  SemanticColor,
  Size,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { InputMaskDefinition, InputMaskPreset, InputMaskSlot, InputMaskSource, InputMaskValue } from '@umstack/core'

let nextMaskedInputId = 0

@Component({
  selector: 'um-masked-input',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      [class]="cls('input-wrapper masked-input-wrapper', class())"
      [attr.data-variant]="variant() ?? null"
      [attr.data-color]="color() ?? null"
      [attr.data-size]="size() ?? null"
      [attr.data-radius]="radius() ?? null"
      [attr.data-label-placement]="placement()"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="errorMessage() ? 'true' : null"
    >
      @if (label() && placement() !== 'inside') {
        <label [for]="id" class="input-label">{{ label() }}</label>
      }
      <div class="input-field-wrapper">
        @if (label() && placement() === 'inside') {
          <label [for]="id" class="input-label">{{ label() }}</label>
        }
        <div class="input-inner-wrapper">
          <input
            #inputEl
            type="text"
            [id]="id"
            class="input"
            dir="ltr"
            [attr.inputmode]="view().inputMode"
            [attr.autocomplete]="autoComplete() ?? 'off'"
            autocapitalize="none"
            autocorrect="off"
            spellcheck="false"
            [attr.value]="initial().masked"
            [attr.placeholder]="placeholder() ?? null"
            [disabled]="disabled() ?? false"
            [readOnly]="readOnly() ?? false"
            [required]="required() ?? false"
            [attr.aria-label]="ariaLabel() ?? null"
            [attr.aria-labelledby]="ariaLabelledby() ?? null"
            [attr.aria-describedby]="view().describedBy ?? null"
            [attr.aria-invalid]="errorMessage() ? 'true' : null"
          />
          <input
            #hiddenEl
            type="hidden"
            [attr.name]="name() ?? null"
            [attr.value]="initial().submitted"
            [disabled]="disabled() ?? false"
          />
        </div>
      </div>
      @if (view().helper) {
        <div class="input-helper" [id]="id + '-helper'">
          <span [class]="errorMessage() ? 'input-error' : 'input-description'">{{ view().helper }}</span>
        </div>
      }
    </div>
  `,
})
export class UmMaskedInput {
  readonly mask = input.required<InputMaskSource>()
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly submitValue = input<'raw' | 'masked' | undefined>(undefined)
  readonly incompleteMessage = input<string | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly placeholder = input<string | undefined>(undefined)
  readonly autoComplete = input<string | undefined>(undefined)
  readonly inputMode = input<MaskedInputOptions['inputMode']>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly variant = input<InputVariant | undefined>(undefined)
  readonly color = input<SemanticColor | undefined>(undefined)
  readonly size = input<Size | undefined>(undefined)
  readonly radius = input<Radius | undefined>(undefined)
  readonly labelPlacement = input<LabelPlacement | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })

  /** Emits the raw and the shown value, and whether every slot is filled, just before `valueChange`. */
  readonly maskChange = output<InputMaskValue>()
  /** Emits the raw value. */
  readonly valueChange = output<string>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly id = `um-masked-input-${++nextMaskedInputId}`
  protected readonly placement = computed(() => this.labelPlacement() ?? 'outside')
  private readonly options = computed<MaskedInputOptions>(() => ({
    mask: this.mask(),
    value: this.value(),
    defaultValue: this.defaultValue(),
    submitValue: this.submitValue(),
    incompleteMessage: this.incompleteMessage(),
    inputMode: this.inputMode(),
    description: this.description(),
    errorMessage: this.errorMessage(),
    i18n: this.i18n(),
  }))
  protected readonly view = computed(() => maskedInputView(this.id, this.options(), this.ariaDescribedby()))
  // The controller owns the live values, so the template only supplies the first ones.
  protected readonly initial = computed(() => (this.firstView ??= this.view()))
  private firstView: MaskedInputView | undefined
  private readonly inputEl = viewChild.required<ElementRef<HTMLInputElement>>('inputEl')
  private readonly hiddenEl = viewChild.required<ElementRef<HTMLInputElement>>('hiddenEl')
  private readonly version = signal(0)
  private controller: InputMaskController | undefined

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => {
      this.version()
      this.controller?.update(this.options())
    })
    afterNextRender(() => {
      this.controller = new InputMaskController(this.inputEl().nativeElement, this.options(), {
        hiddenInput: this.hiddenEl().nativeElement,
        onValueChange: details => {
          this.maskChange.emit(details)
          this.valueChange.emit(details.value)
        },
        onSettle: () => this.version.update(version => version + 1),
      })
      destroyRef.onDestroy(() => this.controller?.dispose())
    })
  }
}
