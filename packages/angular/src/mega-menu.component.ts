import '@umstack/core/css/mega-menu'
import {
  afterNextRender,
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
import {
  acceptsSelection,
  cls,
  MegaMenuController,
  megaMenuHasPanel,
  resolveMegaMenuHref,
  type MegaMenuColumn,
  type MegaMenuFeatured,
  type MegaMenuItem,
  type MegaMenuLink,
  type MegaMenuOptions,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { MegaMenuColumn, MegaMenuFeatured, MegaMenuItem, MegaMenuLink, MegaMenuOptions }

let nextNgMegaId = 0

@Component({
  selector: 'um-mega-menu',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav #navEl [class]="cls('mega-menu', class())" [attr.aria-label]="label() ?? i18n().t('navigation.main', 'Main navigation')">
      <ul class="mega-menu-bar">
        @for (item of items(); track item.value) {
          <li class="mega-menu-item">
            @if (!hasPanel(item)) {
              <a
                class="mega-menu-top-link"
                [attr.href]="hrefOf(item.href, item.disabled)"
                [attr.data-value]="item.value"
                [attr.data-active]="item.active ? 'true' : null"
                [attr.data-disabled]="item.disabled ? 'true' : null"
                [attr.aria-current]="item.active ? 'page' : null"
                [attr.aria-disabled]="item.disabled ? 'true' : null"
                [attr.tabindex]="item.disabled ? -1 : null"
                (click)="onLinkClick(hrefOf(item.href, item.disabled), item.disabled, $event)"
              >{{ item.label }}</a>
            } @else {
              <button
                type="button"
                class="mega-menu-trigger"
                [attr.data-value]="item.value"
                [attr.data-active]="item.active ? 'true' : null"
                [attr.data-disabled]="item.disabled ? 'true' : null"
                [attr.aria-expanded]="resolvedOpen() === item.value"
                [attr.aria-controls]="baseId + '-' + item.value"
                [disabled]="item.disabled ?? false"
                (click)="!item.disabled && setOpen(resolvedOpen() === item.value ? null : item.value)"
              >
                {{ item.label }}
                <svg class="mega-menu-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>
              <div [id]="baseId + '-' + item.value" class="mega-menu-panel" [attr.data-value]="item.value" [hidden]="resolvedOpen() !== item.value">
                <div class="mega-menu-grid">
                  @for (col of item.columns ?? []; track col.heading ?? $index) {
                    <section class="mega-menu-column">
                      @if (col.heading) { <p class="mega-menu-column-heading">{{ col.heading }}</p> }
                      <ul class="mega-menu-links">
                        @for (link of col.links; track link.label + '-' + $index) {
                          <li>
                            <a
                              class="mega-menu-link"
                              [attr.href]="hrefOf(link.href, link.disabled)"
                              [attr.data-disabled]="link.disabled ? 'true' : null"
                              [attr.aria-disabled]="link.disabled ? 'true' : null"
                              [attr.tabindex]="link.disabled ? -1 : null"
                              (click)="onLinkClick(hrefOf(link.href, link.disabled), link.disabled, $event)"
                            >
                              <span class="mega-menu-link-title">
                                {{ link.label }}
                                @if (link.badge) { <span class="mega-menu-link-badge">{{ link.badge }}</span> }
                              </span>
                              @if (link.description) { <span class="mega-menu-link-desc">{{ link.description }}</span> }
                            </a>
                          </li>
                        }
                      </ul>
                    </section>
                  }
                  @if (item.featured; as feat) {
                    <a class="mega-menu-featured" [attr.href]="hrefOf(feat.href, false)" (click)="onLinkClick(hrefOf(feat.href, false), false, $event)">
                      <span class="mega-menu-featured-title">{{ feat.title }}</span>
                      @if (feat.description) { <span class="mega-menu-featured-desc">{{ feat.description }}</span> }
                      @if (feat.cta) { <span class="mega-menu-featured-cta">{{ feat.cta }}</span> }
                    </a>
                  }
                </div>
                @if (item.footerLinks && item.footerLinks.length > 0) {
                  <div class="mega-menu-footer">
                    @for (fl of item.footerLinks; track fl.label + '-' + $index) {
                      <a
                        class="mega-menu-footer-link"
                        [attr.href]="hrefOf(fl.href, fl.disabled)"
                        [attr.data-disabled]="fl.disabled ? 'true' : null"
                        [attr.aria-disabled]="fl.disabled ? 'true' : null"
                        (click)="onLinkClick(hrefOf(fl.href, fl.disabled), fl.disabled, $event)"
                      >{{ fl.label }}</a>
                    }
                  </div>
                }
              </div>
            }
          </li>
        }
      </ul>
    </nav>
  `,
})
export class UmMegaMenu {
  readonly items = input<readonly MegaMenuItem[]>([])
  readonly label = input<string | undefined>(undefined)
  readonly openValue = input<string | null | undefined>(undefined)
  readonly defaultOpenValue = input<string | null>(null)
  readonly class = input<string | undefined>(undefined)

  readonly openValueChange = output<string | null>()
  readonly navigate = output<{ href: string; event: Event }>()

  protected readonly cls = cls
  protected readonly i18n = injectI18n()
  protected readonly baseId = `um-mega-ng-${++nextNgMegaId}`
  private readonly navEl = viewChild.required<ElementRef<HTMLElement>>('navEl')
  private readonly internalOpen = signal<string | null | undefined>(undefined)

  protected readonly resolvedOpen = computed(() => {
    const controlled = this.openValue()
    if (controlled !== undefined) return controlled
    const internal = this.internalOpen()
    return internal !== undefined ? internal : this.defaultOpenValue()
  })

  constructor() {
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.style.display = 'contents'
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      const controller = new MegaMenuController({
        root: this.navEl().nativeElement,
        getOpenValue: () => this.resolvedOpen(),
        setOpenValue: next => this.setOpen(next),
      })
      controller.connect()
      destroyRef.onDestroy(() => controller.disconnect())
    })
  }

  protected hasPanel(item: MegaMenuItem): boolean {
    return megaMenuHasPanel(item)
  }

  protected hrefOf(href: string | undefined, disabled: boolean | undefined): string | null {
    return resolveMegaMenuHref(href, disabled) ?? null
  }

  protected setOpen(next: string | null): void {
    if (this.resolvedOpen() === next) return
    if (this.openValue() === undefined) this.internalOpen.set(next)
    this.openValueChange.emit(next)
  }

  protected onLinkClick(href: string | null, disabled: boolean | undefined, event: MouseEvent): void {
    if (!acceptsSelection(event, disabled)) return
    this.setOpen(null)
    if (href) this.navigate.emit({ href, event })
  }
}
