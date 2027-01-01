import '@umstack/core/css/cookie-consent'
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
import { CookieConsentController } from '@umstack/core'
import type { CookieCategory, CookieConsentChoice, CookieConsentOptions, OverlayQueue } from '@umstack/core'
import { injectI18n } from './i18n.js'

export { readCookieConsent } from '@umstack/core'
export type { CookieCategory, CookieConsentChoice, CookieConsentOptions }

@Component({
  selector: 'um-cookie-consent',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div #rootEl [class]="class() ?? null" data-cookie-consent-root></div>`,
})
export class UmCookieConsent {
  readonly open = input<boolean | undefined>(undefined)
  readonly defaultOpen = input<boolean | undefined>(undefined)
  readonly modal = input<boolean | undefined>(undefined)
  readonly placement = input<'bottom' | 'center' | undefined>(undefined)
  readonly title = input<string | undefined>(undefined)
  readonly description = input<string | undefined>(undefined)
  readonly categories = input<readonly CookieCategory[] | undefined>(undefined)
  readonly value = input<Readonly<Record<string, boolean>> | undefined>(undefined)
  readonly acceptAllLabel = input<string | undefined>(undefined)
  readonly rejectAllLabel = input<string | undefined>(undefined)
  readonly customizeLabel = input<string | undefined>(undefined)
  readonly saveLabel = input<string | undefined>(undefined)
  readonly storageKey = input<string | undefined>(undefined)
  readonly queue = input<boolean | OverlayQueue | undefined>(undefined)
  readonly policyHref = input<string | undefined>(undefined)
  readonly policyLabel = input<string | undefined>(undefined)
  readonly disableAnimation = input<boolean | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly openChange = output<boolean>()
  readonly save = output<{ preferences: Record<string, boolean>; choice: CookieConsentChoice }>()

  private readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLDivElement>>('rootEl')
  private readonly options = computed<CookieConsentOptions>(() => ({
    open: this.open(),
    defaultOpen: this.defaultOpen(),
    modal: this.modal(),
    placement: this.placement(),
    title: this.title(),
    description: this.description(),
    categories: this.categories(),
    value: this.value(),
    acceptAllLabel: this.acceptAllLabel(),
    rejectAllLabel: this.rejectAllLabel(),
    customizeLabel: this.customizeLabel(),
    saveLabel: this.saveLabel(),
    storageKey: this.storageKey(),
    queue: this.queue(),
    policyHref: this.policyHref(),
    policyLabel: this.policyLabel(),
    disableAnimation: this.disableAnimation(),
    onOpenChange: open => this.openChange.emit(open),
    onSave: (preferences, choice) => this.save.emit({ preferences, choice }),
    i18n: this.i18n(),
  }))
  private controller: CookieConsentController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) { this.controller.sync(); return }
        this.controller = new CookieConsentController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
