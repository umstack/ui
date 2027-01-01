import '@umstack/core/css/sidebar-nav'
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core'
import { cls, sidebarNavToggleLabel, syncSidebarNavTitles } from '@umstack/core'
import type { SidebarNavGroupOptions, SidebarNavOptions } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { SidebarNavGroupOptions, SidebarNavOptions }

@Component({
  selector: 'um-sidebar-nav',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <nav
      #navEl
      [class]="cls('sidebar-nav', class())"
      [attr.aria-label]="label()"
      [attr.data-collapsible]="collapsible() ? 'true' : null"
      [attr.data-collapsed]="resolvedCollapsed() ? 'true' : null"
    >
      @if (collapsible()) {
        <button
          type="button"
          class="sidebar-nav-toggle"
          [attr.aria-expanded]="!resolvedCollapsed()"
          [attr.aria-label]="toggleLabel()"
          (click)="onToggle()"
        >
          <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
      }
      <ng-content />
    </nav>
  `,
})
export class UmSidebarNav {
  readonly label = input.required<string>()
  readonly collapsed = input<boolean | undefined>(undefined)
  readonly defaultCollapsed = input(false)
  readonly collapsible = input(false)
  readonly collapseLabel = input<string | undefined>(undefined)
  readonly expandLabel = input<string | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly collapsedChange = output<boolean>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  private readonly navEl = viewChild<ElementRef<HTMLElement>>('navEl')
  private readonly internalCollapsed = signal<boolean | undefined>(undefined)

  protected readonly resolvedCollapsed = computed(() => {
    const controlled = this.collapsed()
    if (controlled !== undefined) return controlled
    const internal = this.internalCollapsed()
    return internal !== undefined ? internal : this.defaultCollapsed()
  })

  protected readonly toggleLabel = computed(() =>
    sidebarNavToggleLabel(this.resolvedCollapsed(), {
      collapseLabel: this.collapseLabel(),
      expandLabel: this.expandLabel(),
    }, this.i18n()),
  )

  constructor() {
    afterRenderEffect(() => {
      const collapsed = this.resolvedCollapsed()
      untracked(() => syncSidebarNavTitles(this.navEl()?.nativeElement, collapsed))
    })
  }

  protected onToggle(): void {
    const next = !this.resolvedCollapsed()
    if (this.collapsed() === undefined) this.internalCollapsed.set(next)
    this.collapsedChange.emit(next)
  }
}

@Component({
  selector: 'um-sidebar-nav-group',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <details [class]="cls('sidebar-nav-group', class())" [open]="defaultOpen()">
      <summary class="sidebar-nav-title">{{ title() }}</summary>
      <div class="sidebar-nav-items"><ng-content /></div>
    </details>
  `,
})
export class UmSidebarNavGroup {
  readonly title = input.required<string>()
  readonly defaultOpen = input(false)
  readonly class = input<string | undefined>(undefined)

  protected readonly cls = cls
}
