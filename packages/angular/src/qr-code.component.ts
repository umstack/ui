import '@umstack/core/css/qr-code'
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  untracked,
  viewChild,
} from '@angular/core'
import { cls, QrCodeController, qrCodeStyle, qrCodeView } from '@umstack/core'
import type { QrCodeEncoded, QrCodeError, QrCodeLabels, QrCodeLevel, QrCodeOptions, QrCodeResult } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { QrCodeEncoded, QrCodeError, QrCodeLabels, QrCodeLevel, QrCodeResult }

@Component({
  selector: 'um-qr-code',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <figure
      #rootEl
      [class]="cls('qr-code', class())"
      [style]="style()"
      [attr.data-status]="view().status"
      [attr.data-level]="view().level"
      [attr.data-version]="view().version"
    >
      @let first = initial();
      <div class="qr-code-frame">
        @if (first.path) {
          <svg
            class="qr-code-svg"
            role="img"
            [attr.aria-label]="first.label"
            [attr.width]="first.size"
            [attr.height]="first.size"
            [attr.viewBox]="'0 0 ' + first.modules + ' ' + first.modules"
            shape-rendering="crispEdges"
          >
            <rect class="qr-code-bg" [attr.width]="first.modules" [attr.height]="first.modules" />
            <path class="qr-code-modules" [attr.d]="first.path" />
          </svg>
        } @else {
          <p class="qr-code-message">{{ first.message }}</p>
        }
      </div>
      @if (first.caption) {
        <figcaption class="qr-code-caption">{{ first.caption }}</figcaption>
      }
    </figure>
  `,
})
export class UmQrCode {
  readonly value = input.required<string>()
  readonly level = input<QrCodeLevel | undefined>(undefined)
  readonly size = input<number | undefined>(undefined)
  readonly quietZone = input<number | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly caption = input<string | undefined>(undefined)
  readonly showDownload = input<boolean | undefined>(undefined)
  readonly downloadName = input<string | undefined>(undefined)
  readonly labels = input<Partial<QrCodeLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly download = output<string>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly options = computed<QrCodeOptions>(() => ({
    value: this.value(),
    level: this.level(),
    size: this.size(),
    quietZone: this.quietZone(),
    label: this.label(),
    caption: this.caption(),
    showDownload: this.showDownload(),
    downloadName: this.downloadName(),
    labels: this.labels(),
    i18n: this.i18n(),
    onDownload: svg => this.download.emit(svg),
  }))
  protected readonly style = computed(() => qrCodeStyle(this.options()))
  protected readonly view = computed(() => qrCodeView(this.options()))
  // The first render only, also on the server. After that the controller owns everything inside the root.
  protected readonly initial = computed(() => untracked(() => this.view()))
  private controller: QrCodeController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) {
          this.controller.sync()
          return
        }
        this.controller = new QrCodeController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
