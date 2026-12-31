import '@umstack/core/css/hover-card'
import { ChangeDetectionStrategy, Component, computed, ElementRef, input, output, viewChild } from '@angular/core'
import type { AfterViewChecked } from '@angular/core'
import { cls, HoverCardController } from '@umstack/core'
import type { HoverCardLabels, HoverCardOptions, HoverCardPlacement } from '@umstack/core'
import { connectSlots } from './connect-view.js'
import { injectI18n } from './i18n.js'

export type { HoverCardLabels, HoverCardOptions, HoverCardPlacement } from '@umstack/core'

@Component({
  selector: 'um-hover-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <span #rootEl [class]="cls('hover-card', class())">
      <span class="hover-card-trigger"><ng-content /></span>
      <span class="hover-card-panel" popover="manual"><ng-content select="[content]" /></span>
    </span>
  `,
})
export class UmHoverCard implements AfterViewChecked {
  readonly open = input<boolean | undefined>(undefined)
  readonly defaultOpen = input<boolean | undefined>(undefined)
  readonly placement = input<HoverCardPlacement | undefined>(undefined)
  readonly openDelay = input<number | undefined>(undefined)
  readonly closeDelay = input<number | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly labels = input<Partial<HoverCardLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly openChange = output<boolean>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly config = computed<HoverCardOptions>(() => ({
    open: this.open(),
    defaultOpen: this.defaultOpen(),
    placement: this.placement(),
    openDelay: this.openDelay(),
    closeDelay: this.closeDelay(),
    disabled: this.disabled(),
    label: this.label(),
    labels: this.labels(),
    i18n: this.i18n(),
    onOpenChange: open => this.openChange.emit(open),
  }))
  private readonly renderOnServer = connectSlots(this.rootEl, this.config, HoverCardController)

  ngAfterViewChecked(): void {
    this.renderOnServer()
  }
}
