import '@umstack/core/css/context-menu'
import { ChangeDetectionStrategy, Component, computed, ElementRef, input, output, viewChild } from '@angular/core'
import type { AfterViewChecked } from '@angular/core'
import { cls, ContextMenuController } from '@umstack/core'
import type { ContextMenuAction, ContextMenuItem, ContextMenuLabels, ContextMenuOptions } from '@umstack/core'
import { connectSlots } from './connect-view.js'
import { injectI18n } from './i18n.js'

export type { ContextMenuAction, ContextMenuItem, ContextMenuLabels, ContextMenuOptions } from '@umstack/core'

@Component({
  selector: 'um-context-menu',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div #rootEl [class]="cls('context-menu', class())">
      <ng-content />
      <div class="dropdown context-menu-popup" popover="manual"></div>
    </div>
  `,
})
export class UmContextMenu implements AfterViewChecked {
  readonly items = input<readonly ContextMenuItem[]>([])
  readonly label = input<string | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<ContextMenuLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly action = output<ContextMenuAction>()
  readonly openChange = output<boolean>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly config = computed<ContextMenuOptions>(() => ({
    items: this.items(),
    label: this.label(),
    disabled: this.disabled(),
    labels: this.labels(),
    i18n: this.i18n(),
    onAction: action => this.action.emit(action),
    onOpenChange: open => this.openChange.emit(open),
  }))
  private readonly renderOnServer = connectSlots(this.rootEl, this.config, ContextMenuController)

  ngAfterViewChecked(): void {
    this.renderOnServer()
  }
}
