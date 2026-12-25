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
import { cls, QrCodeController } from '@umstack/core'
import type { QrCodeEncoded, QrCodeError, QrCodeLabels, QrCodeLevel, QrCodeOptions, QrCodeResult } from '@umstack/core'

export type { QrCodeEncoded, QrCodeError, QrCodeLabels, QrCodeLevel, QrCodeResult }

@Component({
  selector: 'um-qr-code',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<figure #rootEl [class]="cls('qr-code', class())"></figure>`,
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
    onDownload: svg => this.download.emit(svg),
  }))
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
