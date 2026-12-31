import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { TESTING_CITY_OPTIONS, testingHelpersContract } from '../../core/test-support/testing-helpers-contract.js'
import { UmSelect } from '../dist/select.js'
import { UmCalendar } from '../dist/calendar.js'
import { UmTab, UmTabList, UmTabPanel, UmTabs } from '../dist/tabs.js'
import { UmCheckbox } from '../dist/checkbox.js'
import { UmSwitch } from '../dist/switch.js'
import { UmInput } from '../dist/input.js'

class TestingHelpersHost {
  readonly options = TESTING_CITY_OPTIONS
  readonly selectedCity = signal('')
  readonly pickedDate = signal('')
  readonly activeTab = signal('overview')
  readonly agreed = signal(false)
  readonly notifications = signal(false)
  readonly title = signal('')
}

Component({
  standalone: true,
  imports: [UmSelect, UmCalendar, UmTabs, UmTabList, UmTab, UmTabPanel, UmCheckbox, UmSwitch, UmInput],
  template: `
    <div>
      <um-select label="Місто" [options]="options" (selectionChange)="selectedCity.set($event.value)" />
      <um-calendar label="Дата події" defaultFocusedValue="2026-03-01" (valueChange)="pickedDate.set($event)" />
      <um-tabs>
        <um-tab-list>
          <um-tab tabId="overview" [selected]="activeTab() === 'overview'" (click)="activeTab.set('overview')">Огляд</um-tab>
          <um-tab tabId="details" [selected]="activeTab() === 'details'" (click)="activeTab.set('details')">Деталі</um-tab>
        </um-tab-list>
        <um-tab-panel tabId="overview" [hidden]="activeTab() !== 'overview'">Панель огляду</um-tab-panel>
        <um-tab-panel tabId="details" [hidden]="activeTab() !== 'details'">Панель деталей</um-tab-panel>
      </um-tabs>
      <um-checkbox (valueChange)="agreed.set($event)">Погоджуюся з умовами</um-checkbox>
      <um-switch [(checked)]="notifications">Сповіщення поштою</um-switch>
      <um-inp label="Назва події" (valueChange)="title.set($event)" />
    </div>
  `,
})(TestingHelpersHost)

testingHelpersContract('angular', async () => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const container = document.createElement('div')
  document.body.append(container)
  const ref = createComponent(TestingHelpersHost, {
    environmentInjector: app.injector,
    hostElement: container,
  })
  app.attachView(ref.hostView)
  app.tick()

  return {
    container,
    getState: () => ({
      selectedCity: ref.instance.selectedCity(),
      pickedDate: ref.instance.pickedDate(),
      activeTab: ref.instance.activeTab(),
      agreed: ref.instance.agreed(),
      notifications: ref.instance.notifications(),
      title: ref.instance.title(),
    }),
    flush: async () => { await Promise.resolve(); app.tick() },
    destroy: () => { ref.destroy(); app.destroy() },
  }
})
