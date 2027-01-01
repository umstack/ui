import '@umstack/core/css/barcode-scanner'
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
import { BarcodeScannerState, cls, connectBarcodeScanner, syncBarcodeScanner } from '@umstack/core'
import type {
  BarcodeDetectorFn,
  BarcodeFormat,
  BarcodeScannerLabels,
  BarcodeScannerOptions,
  BarcodeScannerVariant,
  BarcodeScanResult,
  MediaDeviceProvider,
  Radius,
  ValidationBehavior,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { BarcodeDetectorFn, BarcodeFormat, BarcodeScannerLabels, BarcodeScannerVariant, BarcodeScanResult }

let nextBarcodeScannerId = 0

@Component({
  selector: 'um-barcode-scanner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #rootEl
      [class]="cls('barcode-scanner', class())"
      role="group"
      [attr.aria-label]="view().groupLabel ?? null"
      [attr.aria-labelledby]="view().groupLabelledby ?? null"
      [attr.data-variant]="variant() ?? 'flat'"
      [attr.data-radius]="radius() ?? null"
      [attr.data-scanning]="view().scanning ? 'true' : null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-readonly]="readOnly() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <label [id]="id + '-label'" [for]="id + '-input'" class="barcode-scanner-label">{{ label() }}</label>
      }
      <div class="barcode-scanner-row">
        <input
          [id]="id + '-input'"
          type="text"
          class="barcode-scanner-input"
          [attr.name]="name() ?? null"
          autocomplete="off"
          spellcheck="false"
          [attr.placeholder]="view().placeholder || null"
          [attr.pattern]="view().pattern ?? null"
          [value]="view().value"
          [disabled]="disabled() ?? false"
          [readOnly]="readOnly() ?? false"
          [required]="view().behavior === 'native' && view().inputRequired"
          [attr.aria-required]="view().behavior === 'aria' && view().inputRequired ? 'true' : null"
          [attr.aria-label]="label() ? null : view().labels.inputLabel"
          [attr.aria-describedby]="view().describedBy ?? null"
          [attr.aria-invalid]="view().error ? 'true' : null"
        />
        <div class="barcode-scanner-actions">
          <button type="button" class="barcode-scanner-button" data-action="scan" [hidden]="view().scanning || view().busy || !view().canScan" [disabled]="view().locked">
            {{ view().labels.startScan }}
          </button>
          <button type="button" class="barcode-scanner-button" data-action="stop" [hidden]="!view().scanning && !view().busy" [disabled]="view().locked">
            {{ view().labels.stopScan }}
          </button>
          <button type="button" class="barcode-scanner-button" data-action="image" [hidden]="!view().canScan" [disabled]="view().locked">
            {{ view().labels.scanFromImage }}
          </button>
          <button type="button" class="barcode-scanner-button" data-action="clear" [disabled]="view().locked" [attr.aria-disabled]="view().canClear ? null : 'true'">
            {{ view().labels.clear }}
          </button>
        </div>
      </div>
      <div class="barcode-scanner-viewport" [hidden]="!view().scanning">
        <video class="barcode-scanner-video" playsinline muted autoplay [attr.aria-label]="view().labels.livePreviewLabel"></video>
        <div class="barcode-scanner-reticle" aria-hidden="true"></div>
      </div>
      <input type="file" class="barcode-scanner-file" accept="image/*" tabindex="-1" aria-hidden="true" [disabled]="disabled() ?? false" />
      <p [id]="id + '-hint'" class="barcode-scanner-hint" [hidden]="!view().hint">{{ view().hint }}</p>
      <p [id]="id + '-device-error'" class="barcode-scanner-device-error" role="alert" [hidden]="!view().deviceError">{{ view().deviceError }}</p>
      @if (description()) {
        <p [id]="id + '-description'" class="barcode-scanner-description">{{ description() }}</p>
      }
      <p [id]="id + '-error'" class="barcode-scanner-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      <p class="barcode-scanner-status" role="status">{{ view().status }}</p>
    </div>
  `,
})
export class UmBarcodeScanner {
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly formats = input<readonly BarcodeFormat[] | undefined>(undefined)
  readonly continuous = input<boolean | undefined>(undefined)
  readonly scanInterval = input<number | undefined>(undefined)
  readonly placeholder = input<string | undefined>(undefined)
  readonly pattern = input<string | undefined>(undefined)
  readonly mediaProvider = input<MediaDeviceProvider | undefined>(undefined)
  readonly detect = input<BarcodeDetectorFn | undefined>(undefined)
  readonly labels = input<Partial<BarcodeScannerLabels> | undefined>(undefined)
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
  readonly variant = input<BarcodeScannerVariant | undefined>(undefined)
  readonly radius = input<Radius | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<string>()
  readonly scan = output<BarcodeScanResult>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly id = `um-barcode-scanner-${++nextBarcodeScannerId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: BarcodeScannerState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: BarcodeScannerOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      formats: this.formats(),
      continuous: this.continuous(),
      scanInterval: this.scanInterval(),
      placeholder: this.placeholder(),
      pattern: this.pattern(),
      mediaProvider: this.mediaProvider(),
      detect: this.detect(),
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
    this.state ??= new BarcodeScannerState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncBarcodeScanner(this.rootEl().nativeElement, this.view(), this.state?.stream ?? null))
    afterNextRender(() => {
      destroyRef.onDestroy(connectBarcodeScanner(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        onScan: result => this.scan.emit(result),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
