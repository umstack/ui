import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, type Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { directionContract, type DirectionKind } from '../../core/test-support/direction-contract.js'
import { UmBadge } from '../dist/badge.js'
import { UmDateInput } from '../dist/date-input.js'
import { UmInputOtp } from '../dist/input-otp.js'
import { UmScrollShadow } from '../dist/scroll-shadow.js'
import { UmStat } from '../dist/stat.js'

const templates: Record<DirectionKind, string> = {
  'date-input': '<um-date-input locale="he-IL" defaultValue="2026-09-15" />',
  'arabic-date-input': '<um-date-input locale="ar-EG" defaultValue="2026-09-15" />',
  'input-otp': '<um-input-otp [length]="4" />',
  'scroll-shadow': '<um-scroll-shadow orientation="horizontal"><p>Wide</p></um-scroll-shadow>',
  'signed-text': '<um-badge content="99+" /><um-stat label="Sales" value="12" trend="+12%" />',
  tabs: '',
}
const views = Object.fromEntries(Object.entries(templates).map(([kind, template]) => {
  class Host {}
  Component({ standalone: true, imports: [UmBadge, UmDateInput, UmInputOtp, UmScrollShadow, UmStat], template })(Host)
  return [kind, Host]
})) as Record<DirectionKind, Type<unknown>>

directionContract('Angular', async (host, kind) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(views[kind], { environmentInjector: app.injector, hostElement: host })
  app.attachView(ref.hostView)
  return {
    flush: async () => { app.tick(); await Promise.resolve(); app.tick() },
    destroy: () => { ref.destroy(); app.destroy() },
  }
}, { tabsKeyboard: false })
