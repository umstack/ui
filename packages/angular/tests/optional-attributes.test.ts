import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { afterEach, expect, it } from 'vitest'
import { UmBreadcrumbItem, UmBreadcrumbs } from '../dist/breadcrumbs.js'
import { UmNumberInput } from '../dist/number-input.js'
import { UmSlider } from '../dist/slider.js'
import { UmSwitch } from '../dist/switch.js'
import { UmTextarea } from '../dist/textarea.js'
import { UmUpload } from '../dist/upload.js'

const cleanups: Array<() => void> = []
afterEach(() => { for (const cleanup of cleanups.splice(0)) cleanup() })

async function render(imports: unknown[], template: string) {
  class Host {}
  Component({ standalone: true, imports: imports as never[], template })(Host)
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const host = document.body.appendChild(document.createElement('div'))
  app.attachView(createComponent(Host, { environmentInjector: app.injector, hostElement: host }).hostView)
  app.tick()
  cleanups.push(() => { app.destroy(); host.remove() })
  return host
}

it('sends nothing for fields that have no name', async () => {
  const host = await render([UmNumberInput, UmSlider, UmSwitch, UmTextarea, UmUpload], `
    <form>
      <um-number-input label="Seats" /><um-slider label="Volume" /><um-switch [checked]="true">Sound</um-switch>
      <um-switch [checked]="true">Light</um-switch><um-textarea label="Note" /><um-upload label="Files" />
    </form>
  `)
  const controls = [...host.querySelectorAll<HTMLInputElement>('input, textarea')]
  expect(controls.length).toBeGreaterThanOrEqual(6)
  expect(controls.map(control => control.name).filter(Boolean)).toEqual([])
  expect([...new FormData(host.querySelector('form')!).keys()]).toEqual([])
  expect(host.querySelectorAll('[id="null"]')).toHaveLength(0)
})

it('shows the text of a breadcrumb that is a link', async () => {
  const host = await render([UmBreadcrumbs, UmBreadcrumbItem], `
    <um-breadcrumbs>
      <um-breadcrumb-item href="/courses">Courses</um-breadcrumb-item>
      <um-breadcrumb-item>Archive</um-breadcrumb-item>
      <um-breadcrumb-item href="/courses/law" [isCurrent]="true">Law</um-breadcrumb-item>
    </um-breadcrumbs>
  `)
  expect(host.querySelector('a')?.textContent?.trim()).toBe('Courses')
  expect([...host.querySelectorAll('li')].map(item => item.textContent?.trim())).toEqual(['Courses', 'Archive', 'Law'])
})
