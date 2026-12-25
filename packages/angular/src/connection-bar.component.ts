import '@umstack/core/css/connection-bar'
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
import { cls, ConnectionBarController } from '@umstack/core'
import type { ConnectionBarOptions, ConnectionStatus } from '@umstack/core'

export type { ConnectionBarOptions, ConnectionStatus }

@Component({
  selector: 'um-connection-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<div #rootEl [class]="cls('connection-bar', class())"></div>`,
})
export class UmConnectionBar {
  readonly status = input<ConnectionStatus | undefined>(undefined)
  readonly placement = input<'top' | 'bottom' | 'inline' | undefined>(undefined)
  readonly onlineDuration = input<number | undefined>(undefined)
  readonly offlineMessage = input<string | undefined>(undefined)
  readonly reconnectingMessage = input<string | undefined>(undefined)
  readonly onlineMessage = input<string | undefined>(undefined)
  readonly retryLabel = input<string | undefined>(undefined)
  readonly dismissLabel = input<string | undefined>(undefined)
  readonly disableAnimation = input<boolean | undefined>(undefined)
  readonly showRetry = input<boolean | undefined>(true)
  readonly class = input<string | undefined>(undefined)

  readonly retry = output<void>()
  readonly statusChange = output<ConnectionStatus>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLDivElement>>('rootEl')
  private readonly options = computed<ConnectionBarOptions>(() => ({
    status: this.status(),
    placement: this.placement(),
    onlineDuration: this.onlineDuration(),
    offlineMessage: this.offlineMessage(),
    reconnectingMessage: this.reconnectingMessage(),
    onlineMessage: this.onlineMessage(),
    retryLabel: this.retryLabel(),
    dismissLabel: this.dismissLabel(),
    disableAnimation: this.disableAnimation(),
    onRetry: this.showRetry() !== false ? () => this.retry.emit() : undefined,
    onStatusChange: next => this.statusChange.emit(next),
  }))
  private controller: ConnectionBarController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) { this.controller.sync(); return }
        this.controller = new ConnectionBarController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
