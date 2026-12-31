import '@umstack/core/css/signature-pad'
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
import { cls, connectSignaturePad, SignaturePadState, syncSignaturePad } from '@umstack/core'
import type {
  Radius,
  Signature,
  SignaturePadLabels,
  SignaturePadOptions,
  SignaturePadVariant,
  SignaturePngOptions,
  ValidationBehavior,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export { parseSignature, signatureToPng } from '@umstack/core'
export type { Signature, SignaturePadLabels, SignaturePadVariant, SignaturePngOptions }

let nextSignaturePadId = 0

@Component({
  selector: 'um-signature-pad',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #rootEl
      [class]="cls('signature-pad', class())"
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
        <label [id]="id + '-label'" [for]="id + '-input'" class="signature-pad-label">{{ label() }}</label>
      }
      <div class="signature-pad-surface" [attr.data-blank]="view().blank ? '' : null">
        <svg class="signature-pad-image" viewBox="0 0 480 160" role="img" [attr.aria-label]="view().imageLabel">
          <g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <path class="signature-pad-ink" [attr.d]="view().path" />
            <path class="signature-pad-live" />
          </g>
          <text
            class="signature-pad-name"
            x="240"
            [attr.y]="view().nameY"
            text-anchor="middle"
            font-family="Segoe Script, Snell Roundhand, cursive"
            [attr.font-size]="view().nameSize"
            fill="currentColor"
          >{{ view().name }}</text>
        </svg>
        <span class="signature-pad-hint" aria-hidden="true">{{ view().labels.hint }}</span>
      </div>
      <div class="signature-pad-actions">
        <button
          type="button"
          class="signature-pad-button"
          data-action="undo"
          [disabled]="view().locked"
          [attr.aria-disabled]="view().canUndo ? undefined : 'true'"
        >{{ view().labels.undo }}</button>
        <button
          type="button"
          class="signature-pad-button"
          data-action="clear"
          [disabled]="view().locked"
          [attr.aria-disabled]="view().canClear ? undefined : 'true'"
        >{{ view().labels.clear }}</button>
      </div>
      <label [for]="id + '-input'" class="signature-pad-type">{{ view().labels.type }}</label>
      <input
        [id]="id + '-input'"
        type="text"
        class="signature-pad-input"
        dir="auto"
        autocomplete="name"
        spellcheck="false"
        maxlength="100"
        [value]="view().text"
        [disabled]="disabled() ?? false"
        [readOnly]="readOnly() ?? false"
        [required]="view().behavior === 'native' && view().inputRequired"
        [attr.aria-required]="view().behavior === 'aria' && view().inputRequired ? 'true' : null"
        [attr.aria-describedby]="view().describedBy ?? null"
        [attr.aria-invalid]="view().error ? 'true' : null"
      />
      <input type="hidden" class="signature-pad-value" [attr.name]="name() ?? null" [value]="view().value" [disabled]="disabled() ?? false" />
      @if (description()) {
        <p [id]="id + '-description'" class="signature-pad-description">{{ description() }}</p>
      }
      <p [id]="id + '-error'" class="signature-pad-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      <p class="signature-pad-status" role="status">{{ view().status }}</p>
    </div>
  `,
})
export class UmSignaturePad {
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly labels = input<Partial<SignaturePadLabels> | undefined>(undefined)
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
  readonly variant = input<SignaturePadVariant | undefined>(undefined)
  readonly radius = input<Radius | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  /** Emits the signature as an SVG document, or an empty string. */
  readonly valueChange = output<string>()

  protected readonly cls = cls
  protected readonly id = `um-signature-pad-${++nextSignaturePadId}`
  private readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: SignaturePadState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: SignaturePadOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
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
      i18n: this.i18n(),
    }
    // Inputs are not readable in the constructor, so the state starts with the first render.
    this.state ??= new SignaturePadState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncSignaturePad(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectSignaturePad(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        render: () => this.version.update(version => version + 1),
      }))
    })
  }
}
