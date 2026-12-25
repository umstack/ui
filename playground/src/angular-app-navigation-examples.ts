import '@angular/compiler'
import { Component, signal, type Type } from '@angular/core'
import { UmAccountSwitcher } from '@umstack/angular/account-switcher'
import { UmAppFrame } from '@umstack/angular/app-frame'
import { UmBottomNav } from '@umstack/angular/bottom-nav'
import { UmBreadcrumbItem, UmBreadcrumbs } from '@umstack/angular/breadcrumbs'
import { UmHelpPanel } from '@umstack/angular/help-panel'
import { UmMegaMenu } from '@umstack/angular/mega-menu'
import { UmNavigationProgress } from '@umstack/angular/navigation-progress'
import { UmPageHeader } from '@umstack/angular/page-header'
import { reorderTabBarItems, UmTabBar, type TabBarCloseEvent, type TabBarReorderEvent } from '@umstack/angular/tab-bar'
import { UmTableOfContents } from '@umstack/angular/table-of-contents'
import {
  sampleAccountActions,
  sampleAccounts,
  sampleBottomNavItems,
  sampleBreadcrumbTrail,
  sampleHelpContexts,
  sampleMegaMenuItems,
  samplePageHeaderTabs,
  sampleTabBarItems,
  sampleTocItems,
} from './app-navigation-example-data'

class AppFrameHost {
  readonly folded = signal(false)
  readonly mobileOpen = signal(false)
}
Component({
  standalone: true,
  imports: [UmAppFrame],
  template: `
    <div style="display:grid;gap:0.5rem;inline-size:100%">
      <um-app-frame [collapsible]="true" [sidebarCollapsed]="folded()" [mobileMenuOpen]="mobileOpen()" (sidebarCollapsedChange)="folded.set($event)" (mobileMenuOpenChange)="mobileOpen.set($event)">
        <div slot="header" style="display:flex;justify-content:space-between;inline-size:100%;gap:0.5rem">
          <strong>Angular Portal</strong>
          <div style="display:flex;gap:0.5rem">
            <button type="button" (click)="folded.set(!folded())">{{ folded() ? 'Expand' : 'Fold' }}</button>
            <button type="button" (click)="mobileOpen.set(!mobileOpen())">{{ mobileOpen() ? 'Close menu' : 'Phone menu' }}</button>
          </div>
        </div>
        <nav slot="sidebar" aria-label="Angular frame nav"><a href="#ng-courses" (click)="$event.preventDefault()">Courses</a></nav>
        <p style="margin:0">Angular AppFrame workspace content.</p>
      </um-app-frame>
      <output aria-live="polite">Folded: {{ folded() }}; Mobile menu: {{ mobileOpen() }}</output>
    </div>
  `,
})(AppFrameHost)

class BottomNavHost {
  readonly items = sampleBottomNavItems
  readonly value = signal('courses')
  onSelect(e: { value: string; event?: Event }) {
    e.event?.preventDefault()
    this.value.set(e.value)
  }
}
Component({
  standalone: true,
  imports: [UmBottomNav],
  template: `
    <div style="display:grid;gap:0.5rem;max-inline-size:26rem">
      <um-bottom-nav position="static" label="Angular phone navigation" [items]="items" [value]="value()" (select)="onSelect($event)" />
      <output aria-live="polite">Active tab: {{ value() }}</output>
    </div>
  `,
})(BottomNavHost)

class TabBarHost {
  readonly items = signal([...sampleTabBarItems])
  readonly value = signal('overview')
  private count = sampleTabBarItems.length
  onClose(event: TabBarCloseEvent) {
    const next = this.items().filter(t => t.value !== event.value)
    this.items.set(next)
    if (this.value() === event.value) this.value.set(next[0]?.value ?? '')
  }
  onReorder(event: TabBarReorderEvent) {
    this.items.update(prev => reorderTabBarItems(prev, event.fromIndex, event.toIndex))
  }
  onAdd() {
    this.count += 1
    const added = { value: `tab-${this.count}`, label: `Module ${this.count}`, closable: true }
    this.items.update(prev => [...prev, added])
    this.value.set(added.value)
  }
}
Component({
  standalone: true,
  imports: [UmTabBar],
  template: `
    <div style="display:grid;gap:0.5rem;inline-size:100%">
      <um-tab-bar label="Angular course tabs" [items]="items()" [value]="value()" [addable]="true" [reorderable]="true" [maxVisible]="4" (valueChange)="value.set($event)" (close)="onClose($event)" (add)="onAdd()" (reorder)="onReorder($event)" />
      <output aria-live="polite">Active: {{ value() }} ({{ items().length }} tabs)</output>
    </div>
  `,
})(TabBarHost)

class TableOfContentsHost {
  readonly items = sampleTocItems
  readonly active = signal(sampleTocItems[0]!.id)
}
Component({
  standalone: true,
  imports: [UmTableOfContents],
  template: `
    <div style="display:grid;gap:0.5rem;max-inline-size:18rem">
      <um-table-of-contents title="On this page" label="Angular contents" [items]="items" [activeId]="active()" (activeChange)="active.set($event)" />
      <output aria-live="polite">Current section: {{ active() }}</output>
    </div>
  `,
})(TableOfContentsHost)

class PageHeaderHost {
  readonly trail = sampleBreadcrumbTrail
  readonly tabs = samplePageHeaderTabs
  readonly activeTab = signal('overview')
  onTab(e: { value: string; event?: Event }) {
    e.event?.preventDefault()
    this.activeTab.set(e.value)
  }
}
Component({
  standalone: true,
  imports: [UmPageHeader],
  template: `
    <div style="display:grid;gap:0.5rem;inline-size:100%">
      <um-page-header title="Algorithms & Data Structures" subtitle="Angular page header with breadcrumbs, actions, and link tabs." [breadcrumbs]="trail" [tabs]="tabs" [activeTab]="activeTab()" (tabSelect)="onTab($event)">
        <button slot="actions" type="button">Publish</button>
      </um-page-header>
      <output aria-live="polite">Active tab: {{ activeTab() }}</output>
    </div>
  `,
})(PageHeaderHost)

class AccountSwitcherHost {
  readonly items = sampleAccounts
  readonly actions = sampleAccountActions
  readonly value = signal('knu')
  readonly action = signal('None')
  onSelect(e: { value: string; event?: Event }) { e.event?.preventDefault(); this.value.set(e.value) }
  onAction(e: { value: string; event?: Event }) { e.event?.preventDefault(); this.action.set(e.value) }
}
Component({
  standalone: true,
  imports: [UmAccountSwitcher],
  template: `
    <div style="display:grid;gap:0.5rem;max-inline-size:20rem">
      <um-account-switcher [items]="items" [actions]="actions" [value]="value()" [searchable]="true" (select)="onSelect($event)" (action)="onAction($event)" />
      <output aria-live="polite">Workspace: {{ value() }}; Action: {{ action() }}</output>
    </div>
  `,
})(AccountSwitcherHost)

class NavigationProgressHost {
  readonly active = signal(false)
  readonly value = signal<number | undefined>(60)
}
Component({
  standalone: true,
  imports: [UmNavigationProgress],
  template: `
    <div style="display:grid;gap:0.5rem;inline-size:100%">
      <um-navigation-progress position="static" [useNavigationApi]="false" [active]="active()" [value]="value()" [delay]="0" />
      <div style="display:flex;gap:0.5rem">
        <button type="button" (click)="value.set(undefined); active.set(true)">Start</button>
        <button type="button" (click)="active.set(false); value.set(100)">Done</button>
      </div>
      <output aria-live="polite">Active: {{ active() }}; Value: {{ value() ?? 'trickle' }}</output>
    </div>
  `,
})(NavigationProgressHost)

class MegaMenuHost {
  readonly items = sampleMegaMenuItems
  readonly openValue = signal<string | null>(null)
  readonly href = signal('None')
  onNav(e: { href: string; event: Event }) { e.event.preventDefault(); this.href.set(e.href) }
}
Component({
  standalone: true,
  imports: [UmMegaMenu],
  template: `
    <div style="display:grid;gap:0.5rem;inline-size:100%">
      <um-mega-menu label="Angular site navigation" [items]="items" [openValue]="openValue()" (openValueChange)="openValue.set($event)" (navigate)="onNav($event)" />
      <output aria-live="polite">Open: {{ openValue() ?? 'none' }}; Link: {{ href() }}</output>
    </div>
  `,
})(MegaMenuHost)

class HelpPanelHost {
  readonly contexts = sampleHelpContexts
  readonly pageKey = signal('/courses/algorithms')
  readonly open = signal(true)
}
Component({
  standalone: true,
  imports: [UmHelpPanel],
  template: `
    <div style="display:grid;gap:0.5rem;max-inline-size:26rem">
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
        <button type="button" (click)="pageKey.set('/courses/algorithms'); open.set(true)">Course</button>
        <button type="button" (click)="pageKey.set('/billing/invoices'); open.set(true)">Billing</button>
        <button type="button" (click)="open.set(!open())">{{ open() ? 'Hide' : 'Show' }}</button>
      </div>
      <um-help-panel [contexts]="contexts" [pageKey]="pageKey()" [open]="open()" (openChange)="open.set($event)" />
      <output aria-live="polite">Page: {{ pageKey() }}; Open: {{ open() }}</output>
    </div>
  `,
})(HelpPanelHost)

class BreadcrumbOverflowHost {
  readonly trail = sampleBreadcrumbTrail
  readonly maxItems = signal(3)
}
Component({
  standalone: true,
  imports: [UmBreadcrumbs, UmBreadcrumbItem],
  template: `
    <div style="display:grid;gap:0.5rem">
      <um-breadcrumbs [maxItems]="maxItems()">
        @for (crumb of trail; track crumb.label) {
          <um-breadcrumb-item [href]="crumb.href" [isCurrent]="crumb.current ?? false">{{ crumb.label }}</um-breadcrumb-item>
        }
      </um-breadcrumbs>
      <button type="button" style="justify-self:start" (click)="maxItems.set(maxItems() === 3 ? 6 : 3)">
        {{ maxItems() === 3 ? 'Show all' : 'Collapse to 3' }}
      </button>
    </div>
  `,
})(BreadcrumbOverflowHost)

export const angularAppNavigationHosts: Record<
  'app-frame' | 'bottom-nav' | 'tab-bar' | 'table-of-contents' | 'page-header' | 'account-switcher' | 'navigation-progress' | 'mega-menu' | 'help-panel' | 'breadcrumb',
  Type<unknown>
> = {
  'app-frame': AppFrameHost,
  'bottom-nav': BottomNavHost,
  'tab-bar': TabBarHost,
  'table-of-contents': TableOfContentsHost,
  'page-header': PageHeaderHost,
  'account-switcher': AccountSwitcherHost,
  'navigation-progress': NavigationProgressHost,
  'mega-menu': MegaMenuHost,
  'help-panel': HelpPanelHost,
  breadcrumb: BreadcrumbOverflowHost,
}
