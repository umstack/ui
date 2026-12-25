import { Component, computed, ElementRef, inject, input, signal } from '@angular/core'
import { UmButton } from '@umstack/angular/button'
import { UmChip } from '@umstack/angular/chip'
import { UmInput } from '@umstack/angular/input'
import { UmSelect } from '@umstack/angular/select'
import { UmSwitch } from '@umstack/angular/switch'
import { UmTab, UmTabList, UmTabPanel, UmTabs } from '@umstack/angular/tabs'
import { ScreenFrame } from '../angular-screen'
import { focusAfterUpdate, tabFromEvent, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { changeSettings, discardSettings, hasUnsavedSettings, loadSettings, saveSettings, settingsTabs, settingsTexts, startSettings, type SettingsTab, type SettingsValues } from './settings'

@Component({
  selector: 'settings-screen',
  standalone: true,
  imports: [ScreenFrame, UmButton, UmChip, UmInput, UmSelect, UmSwitch, UmTab, UmTabList, UmTabPanel, UmTabs],
  host: { style: 'display: contents' },
  template: `
    <screen-frame
      [heading]="texts().title" [subtitle]="texts().subtitle" [emptyTitle]="texts().emptyTitle" [emptyText]="texts().emptyText"
      [message]="settings().message" [locale]="locale()" [headingLevel]="headingLevel()" [load]="load()" (data)="open($event)"
    >
      <ng-template>
        <form class="screen-stack" novalidate (submit)="save($event)">
          <um-tabs>
            <um-tab-list [ariaLabel]="texts().tabsLabel" (click)="openTab($event)" (keydown)="openTab($event)">
              @for (tab of tabs; track tab) { <um-tab [tabId]="tab" [selected]="settings().tab === tab">{{ texts().tabs[tab] }}</um-tab> }
            </um-tab-list>
            <um-tab-panel tabId="profile" [hidden]="settings().tab !== 'profile'">
              <div class="screen-grid screen-grid-wide">
                <um-inp [label]="texts().name" name="name" autocomplete="name" [noClear]="true" [value]="values().name" [errorMessage]="settings().errors.name" (valueChange)="change({ name: $event })" />
                <um-inp [label]="texts().email" name="email" type="email" autocomplete="email" [noClear]="true" [value]="values().email" [errorMessage]="settings().errors.email" (valueChange)="change({ email: $event })" />
              </div>
            </um-tab-panel>
            <um-tab-panel tabId="region" [hidden]="settings().tab !== 'region'">
              <div class="screen-grid screen-grid-wide">
                <um-select [label]="texts().timeZone" [options]="texts().timeZones" [value]="values().timeZone" (selectionChange)="change({ timeZone: $event.value })" />
                <um-select [label]="texts().weekStart" [options]="texts().weekStarts" [value]="values().weekStart" (selectionChange)="change({ weekStart: $event.value })" />
              </div>
            </um-tab-panel>
            <um-tab-panel tabId="privacy" [hidden]="settings().tab !== 'privacy'">
              <div class="screen-stack">
                <um-switch [checked]="values().showProfile" (checkedChange)="change({ showProfile: $event })">{{ texts().showProfile }}</um-switch>
                <um-switch [checked]="values().shareProgress" (checkedChange)="change({ shareProgress: $event })">{{ texts().shareProgress }}</um-switch>
              </div>
            </um-tab-panel>
          </um-tabs>
          <div class="screen-row">
            <um-btn type="submit" color="primary">{{ texts().save }}</um-btn>
            <um-btn variant="light" (click)="discard()">{{ texts().discard }}</um-btn>
            <um-chip size="sm" variant="flat" [color]="unsaved() ? 'warning' : 'default'">{{ unsaved() ? texts().dirty : texts().clean }}</um-chip>
          </div>
        </form>
      </ng-template>
    </screen-frame>
  `,
})
export class SettingsScreen {
  readonly locale = input<ScreenLocale>('en')
  readonly headingLevel = input<HeadingLevel>(1)
  readonly load = input<LoadScreen<SettingsValues>>(loadSettings)

  readonly tabs = settingsTabs
  readonly settings = signal(startSettings())
  readonly values = computed(() => this.settings().values)
  readonly unsaved = computed(() => hasUnsavedSettings(this.settings()))
  readonly texts = computed(() => settingsTexts[this.locale()])
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

  open(values: SettingsValues) {
    this.settings.set(startSettings(values))
  }

  change(part: Partial<SettingsValues>) {
    this.settings.update(settings => changeSettings(settings, part))
  }

  openTab(event: Event) {
    const tab = tabFromEvent(event)
    if (tab) this.settings.update(settings => ({ ...settings, tab: tab as SettingsTab }))
  }

  save(event: Event) {
    event.preventDefault()
    this.settings.update(settings => saveSettings(settings, this.locale()))
    focusAfterUpdate(() => this.host.nativeElement, 'input[aria-invalid="true"]')
  }

  discard() {
    this.settings.update(settings => discardSettings(settings, this.locale()))
  }
}
