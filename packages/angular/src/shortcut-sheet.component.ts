import '@umstack/core/css/modal'
import '@umstack/core/css/kbd'
import '@umstack/core/css/shortcut-sheet'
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
import { ShortcutSheetController } from '@umstack/core'
import type { OverlayQueue, ShortcutGroup, ShortcutItem, ShortcutSheetOptions } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { ShortcutGroup, ShortcutItem, ShortcutSheetOptions }

@Component({
  selector: 'um-shortcut-sheet',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div #rootEl [class]="class() ?? null" data-shortcut-sheet-root></div>`,
})
export class UmShortcutSheet {
  readonly groups = input<readonly ShortcutGroup[]>([])
  readonly open = input<boolean | undefined>(undefined)
  readonly defaultOpen = input<boolean | undefined>(undefined)
  readonly hotkey = input<string | false | undefined>(undefined)
  readonly searchable = input<boolean | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly searchPlaceholder = input<string | undefined>(undefined)
  readonly emptyContent = input<string | undefined>(undefined)
  readonly closeLabel = input<string | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly queue = input<boolean | OverlayQueue | undefined>(undefined)
  readonly formatResults = input<ShortcutSheetOptions['formatResults']>(undefined)
  readonly disableAnimation = input<boolean | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly openChange = output<boolean>()

  private readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLDivElement>>('rootEl')
  private readonly options = computed<ShortcutSheetOptions>(() => ({
    groups: this.groups(),
    open: this.open(),
    defaultOpen: this.defaultOpen(),
    hotkey: this.hotkey(),
    searchable: this.searchable(),
    label: this.label(),
    searchPlaceholder: this.searchPlaceholder(),
    emptyContent: this.emptyContent(),
    closeLabel: this.closeLabel(),
    locale: this.locale(),
    queue: this.queue(),
    formatResults: this.formatResults(),
    disableAnimation: this.disableAnimation(),
    onOpenChange: open => this.openChange.emit(open),
    i18n: this.i18n(),
  }))
  private controller: ShortcutSheetController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) { this.controller.sync(); return }
        this.controller = new ShortcutSheetController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
