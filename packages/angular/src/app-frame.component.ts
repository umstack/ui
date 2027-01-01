import '@umstack/core/css/app-frame'
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core'
import { AppFrameController, cls, resolveAppFrameLabels, type AppFrameLabels, type AppFrameOptions } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { AppFrameLabels, AppFrameOptions }

@Component({
  selector: 'um-app-frame',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #rootEl
      [class]="cls('app-frame', class())"
      [attr.role]="label() ? 'group' : null"
      [attr.aria-label]="label() ?? null"
      [attr.data-sidebar-collapsed]="resolvedCollapsed() ? 'true' : null"
      [attr.data-mobile-open]="resolvedMobileOpen() ? 'true' : null"
      [attr.data-no-sidebar]="noSidebar() ? 'true' : null"
    >
      @if (skipLink()) {
        <a class="app-frame-skip" [attr.href]="'#' + mainId()">{{ names().skipToContent }}</a>
      }
      <header class="app-frame-header">
        @if (!noSidebar()) {
          <button
            type="button"
            class="app-frame-menu-toggle"
            [attr.aria-expanded]="resolvedMobileOpen()"
            [attr.aria-label]="resolvedMobileOpen() ? names().closeMenu : names().openMenu"
            (click)="setMobileOpen(!resolvedMobileOpen())"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        }
        <div class="app-frame-header-content"><ng-content select="[slot=header]" /></div>
      </header>
      @if (!noSidebar()) {
        <button
          type="button"
          class="app-frame-backdrop"
          tabindex="-1"
          [attr.aria-label]="names().closeMenu"
          (click)="setMobileOpen(false)"
        ></button>
        <aside class="app-frame-sidebar" [attr.aria-label]="sidebarLabel() ?? names().sidebarNavigation">
          @if (collapsible() || resolvedMobileOpen()) {
            <div class="app-frame-sidebar-bar">
              @if (collapsible()) {
                <button
                  type="button"
                  class="app-frame-sidebar-toggle"
                  [attr.aria-expanded]="!resolvedCollapsed()"
                  [attr.aria-label]="resolvedCollapsed() ? names().expandSidebar : names().collapseSidebar"
                  (click)="setCollapsed(!resolvedCollapsed())"
                >
                  <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                    <path d="M15 18l-6-6 6-6" />
                  </svg>
                </button>
              }
              <button
                type="button"
                class="app-frame-drawer-close"
                [attr.aria-label]="names().closeMenu"
                (click)="setMobileOpen(false)"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
          }
          <div class="app-frame-sidebar-content"><ng-content select="[slot=sidebar]" /></div>
        </aside>
      }
      <main [id]="mainId()" class="app-frame-main" tabindex="-1"><ng-content /></main>
      <div class="app-frame-aside"><ng-content select="[slot=aside]" /></div>
      <div class="app-frame-bottom"><ng-content select="[slot=bottomNav]" /></div>
    </div>
  `,
})
export class UmAppFrame {
  readonly label = input<string | undefined>(undefined)
  readonly mainId = input('um-app-main')
  readonly sidebarLabel = input<string | undefined>(undefined)
  readonly sidebarCollapsed = input<boolean | undefined>(undefined)
  readonly defaultSidebarCollapsed = input(false)
  readonly collapsible = input(false)
  readonly mobileMenuOpen = input<boolean | undefined>(undefined)
  readonly defaultMobileMenuOpen = input(false)
  readonly labels = input<Partial<AppFrameLabels> | undefined>(undefined)
  readonly skipLink = input(true)
  readonly noSidebar = input(false)
  readonly class = input<string | undefined>(undefined)

  readonly sidebarCollapsedChange = output<boolean>()
  readonly mobileMenuOpenChange = output<boolean>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly names = computed(() => resolveAppFrameLabels(this.labels(), this.i18n()))
  private readonly rootEl = viewChild.required<ElementRef<HTMLDivElement>>('rootEl')
  private readonly internalCollapsed = signal<boolean | undefined>(undefined)
  private readonly internalMobileOpen = signal<boolean | undefined>(undefined)
  private controller: AppFrameController | undefined

  protected readonly resolvedCollapsed = computed(() => {
    const controlled = this.sidebarCollapsed()
    if (controlled !== undefined) return controlled
    const internal = this.internalCollapsed()
    return internal !== undefined ? internal : this.defaultSidebarCollapsed()
  })

  protected readonly resolvedMobileOpen = computed(() => {
    const controlled = this.mobileMenuOpen()
    if (controlled !== undefined) return controlled
    const internal = this.internalMobileOpen()
    return internal !== undefined ? internal : this.defaultMobileMenuOpen()
  })

  constructor() {
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.style.display = 'contents'
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      this.controller = new AppFrameController(
        this.rootEl().nativeElement,
        () => this.resolvedMobileOpen(),
        () => this.setMobileOpen(false),
      )
      this.controller.connect()
      destroyRef.onDestroy(() => {
        this.controller?.disconnect()
        this.controller = undefined
      })
    })
    afterRenderEffect(() => {
      this.resolvedCollapsed()
      this.resolvedMobileOpen()
      untracked(() => this.controller?.sync())
    })
  }

  protected setCollapsed(next: boolean): void {
    if (this.sidebarCollapsed() === undefined) this.internalCollapsed.set(next)
    this.sidebarCollapsedChange.emit(next)
  }

  protected setMobileOpen(next: boolean): void {
    if (this.mobileMenuOpen() === undefined) this.internalMobileOpen.set(next)
    this.mobileMenuOpenChange.emit(next)
  }
}
