import '@umstack/core/css/page-header'
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core'
import {
  acceptsSelection,
  cls,
  normalizePageHeaderLevel,
  resolvePageHeaderActiveTab,
  resolvePageHeaderBreadcrumbs,
  resolvePageHeaderTabs,
  safeNavigationHref,
  type PageHeaderBreadcrumb,
  type PageHeaderHeadingLevel,
  type PageHeaderOptions,
  type PageHeaderTab,
  type PageHeaderVariant,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type {
  PageHeaderBreadcrumb,
  PageHeaderHeadingLevel,
  PageHeaderOptions,
  PageHeaderTab,
  PageHeaderVariant,
}

export interface PageHeaderTabSelectEvent {
  value: string
  tab: PageHeaderTab
  event: Event
}

@Component({
  selector: 'um-page-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header
      [class]="cls('page-header', class())"
      [attr.data-variant]="variant()"
      [attr.data-sticky]="sticky() ? 'true' : null"
      [attr.data-has-tabs]="tabViews().length > 0 ? 'true' : 'false'"
    >
      @if (safeBack() || crumbs().length > 0) {
        <div class="page-header-top">
          @if (safeBack(); as href) {
            <a class="page-header-back" [attr.href]="href">
              <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              {{ backLabel() ?? i18n().t('navigation.back', 'Back') }}
            </a>
          }
          @if (crumbs().length > 0) {
            <nav [attr.aria-label]="breadcrumbsLabel() ?? i18n().t('breadcrumbs.label', 'Breadcrumb')">
              <ol class="page-header-breadcrumbs">
                @for (crumb of crumbs(); track $index) {
                  <li
                    class="page-header-crumb"
                    [attr.data-current]="crumb.current ? 'true' : null"
                    [attr.aria-current]="crumb.current ? 'page' : null"
                  >
                    @if (crumb.href) {
                      <a class="page-header-crumb-link" [attr.href]="crumb.href">{{ crumb.label }}</a>
                    } @else {
                      <span>{{ crumb.label }}</span>
                    }
                    @if (!crumb.current) {
                      <span class="page-header-crumb-sep" aria-hidden="true">/</span>
                    }
                  </li>
                }
              </ol>
            </nav>
          }
        </div>
      }

      <div class="page-header-row">
        <div class="page-header-heading">
          <div class="page-header-title-row">
            @switch (level()) {
              @case (2) { <h2 class="page-header-title">{{ title() }}</h2> }
              @case (3) { <h3 class="page-header-title">{{ title() }}</h3> }
              @case (4) { <h4 class="page-header-title">{{ title() }}</h4> }
              @case (5) { <h5 class="page-header-title">{{ title() }}</h5> }
              @case (6) { <h6 class="page-header-title">{{ title() }}</h6> }
              @default { <h1 class="page-header-title">{{ title() }}</h1> }
            }
            <div class="page-header-badge"><ng-content select="[slot=badge]" /></div>
          </div>
          @if (subtitle()) {
            <p class="page-header-subtitle">{{ subtitle() }}</p>
          }
        </div>
        <div class="page-header-actions"><ng-content select="[slot=actions]" /></div>
      </div>

      <div class="page-header-extra"><ng-content /></div>

      @if (tabViews().length > 0) {
        <nav class="page-header-tabs-nav" [attr.aria-label]="tabsLabel() ?? i18n().t('navigation.pageSections', 'Page sections')">
          <ul class="page-header-tabs">
            @for (view of tabViews(); track view.tab.value) {
              <li>
                @if (view.tab.href !== undefined) {
                  <a
                    class="page-header-tab"
                    [attr.href]="view.href ?? null"
                    [attr.data-value]="view.tab.value"
                    [attr.data-active]="view.active ? 'true' : null"
                    [attr.data-disabled]="view.disabled ? 'true' : null"
                    [attr.aria-current]="view.active ? 'page' : null"
                    [attr.aria-disabled]="view.disabled ? 'true' : null"
                    [attr.tabindex]="view.disabled ? -1 : null"
                    (click)="onTabClick(view.tab, $event)"
                  >
                    {{ view.tab.label }}
                    @if (view.tab.badge !== undefined && view.tab.badge !== '') {
                      <span class="page-header-tab-badge">{{ view.tab.badge }}</span>
                    }
                  </a>
                } @else {
                  <button
                    type="button"
                    class="page-header-tab"
                    [attr.data-value]="view.tab.value"
                    [attr.data-active]="view.active ? 'true' : null"
                    [attr.data-disabled]="view.disabled ? 'true' : null"
                    [attr.aria-current]="view.active ? 'page' : null"
                    [attr.aria-disabled]="view.disabled ? 'true' : null"
                    [disabled]="view.disabled"
                    (click)="onTabClick(view.tab, $event)"
                  >
                    {{ view.tab.label }}
                    @if (view.tab.badge !== undefined && view.tab.badge !== '') {
                      <span class="page-header-tab-badge">{{ view.tab.badge }}</span>
                    }
                  </button>
                }
              </li>
            }
          </ul>
        </nav>
      }
    </header>
  `,
})
export class UmPageHeader {
  readonly title = input.required<string>()
  readonly subtitle = input<string | undefined>(undefined)
  readonly headingLevel = input<PageHeaderHeadingLevel>(1)
  readonly backHref = input<string | undefined>(undefined)
  readonly backLabel = input<string | undefined>(undefined)
  readonly breadcrumbs = input<readonly PageHeaderBreadcrumb[] | undefined>(undefined)
  readonly breadcrumbsLabel = input<string | undefined>(undefined)
  readonly tabs = input<readonly PageHeaderTab[] | undefined>(undefined)
  readonly tabsLabel = input<string | undefined>(undefined)
  readonly activeTab = input<string | undefined>(undefined)
  readonly defaultActiveTab = input<string | undefined>(undefined)
  readonly variant = input<PageHeaderVariant>('bordered')
  readonly sticky = input(false)
  readonly class = input<string | undefined>(undefined)

  readonly activeTabChange = output<string>()
  readonly tabSelect = output<PageHeaderTabSelectEvent>()

  protected readonly cls = cls
  protected readonly i18n = injectI18n()
  private readonly internalTab = signal<string | undefined>(undefined)

  constructor() {
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.style.display = 'contents'
  }

  protected readonly level = computed(() => normalizePageHeaderLevel(this.headingLevel()))
  protected readonly safeBack = computed(() => safeNavigationHref(this.backHref()))
  protected readonly crumbs = computed(() => resolvePageHeaderBreadcrumbs(this.breadcrumbs()))
  protected readonly resolvedTab = computed(() =>
    resolvePageHeaderActiveTab(this.tabs(), this.activeTab(), this.internalTab() ?? this.defaultActiveTab()),
  )
  protected readonly tabViews = computed(() => resolvePageHeaderTabs(this.tabs(), this.resolvedTab()))

  protected onTabClick(tab: PageHeaderTab, event: MouseEvent): void {
    if (!acceptsSelection(event, tab.disabled)) return
    if (this.activeTab() === undefined) this.internalTab.set(tab.value)
    this.activeTabChange.emit(tab.value)
    this.tabSelect.emit({ value: tab.value, tab, event })
  }
}
