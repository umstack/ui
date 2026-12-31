import '@umstack/core/css/menubar'
import { ChangeDetectionStrategy, Component, computed, ElementRef, input, output, viewChild } from '@angular/core'
import type { AfterViewChecked } from '@angular/core'
import { cls, MenubarController } from '@umstack/core'
import type { MenubarItem, MenubarLabels, MenubarOptions } from '@umstack/core'
import { connectView } from './connect-view.js'
import { injectI18n } from './i18n.js'

export type { MenubarItem, MenubarLabels, MenubarOptions } from '@umstack/core'

@Component({
  selector: 'um-menubar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<div #rootEl [class]="cls('menubar', class())"></div>`,
})
export class UmMenubar implements AfterViewChecked {
  readonly items = input.required<readonly MenubarItem[]>()
  readonly label = input<string | undefined>(undefined)
  readonly labels = input<Partial<MenubarLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly action = output<string>()
  readonly openChange = output<boolean>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly config = computed<MenubarOptions>(() => ({
    items: this.items(),
    label: this.label(),
    labels: this.labels(),
    i18n: this.i18n(),
    onAction: key => this.action.emit(key),
    onOpenChange: open => this.openChange.emit(open),
  }))
  private readonly renderOnServer = connectView(this.rootEl, this.config, MenubarController)

  ngAfterViewChecked(): void {
    this.renderOnServer()
  }
}
