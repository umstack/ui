import '@angular/compiler'
import {
  Component,
  createComponent,
  provideZonelessChangeDetection,
} from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { afterEach, describe, expect, it } from 'vitest'
import { UmRadio } from '../dist/radio.js'
import { UmRadioGroup } from '../dist/radio-group.js'

const cleanups: Array<() => void> = []

afterEach(() => {
  for (const cleanup of cleanups.splice(0).reverse()) cleanup()
  document.body.replaceChildren()
})

async function render<T>(component: new () => T) {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const host = document.createElement('div')
  document.body.append(host)
  const ref = createComponent(component, { environmentInjector: app.injector, hostElement: host })
  app.attachView(ref.hostView)
  app.tick()
  cleanups.push(() => {
    ref.destroy()
    app.destroy()
  })
  return { app, host, ref }
}

describe('Angular UmRadioGroup defect regressions', () => {
  it('generates a shared group name when name is omitted and exposes aria-orientation, aria-disabled, and aria-required', async () => {
    class Host {}
    Component({
      standalone: true,
      imports: [UmRadioGroup, UmRadio],
      template: `
        <um-radio-group orientation="horizontal" [disabled]="true" [required]="true">
          <um-radio value="a">Option A</um-radio>
          <um-radio value="b">Option B</um-radio>
        </um-radio-group>
        <um-radio-group>
          <um-radio value="x">Option X</um-radio>
          <um-radio value="y">Option Y</um-radio>
        </um-radio-group>
      `,
    })(Host)

    const { host } = await render(Host)
    const groups = host.querySelectorAll<HTMLElement>('[role="radiogroup"]')
    expect(groups[0]!.getAttribute('aria-orientation')).toBe('horizontal')
    expect(groups[0]!.getAttribute('aria-disabled')).toBe('true')
    expect(groups[0]!.getAttribute('aria-required')).toBe('true')
    expect(groups[1]!.getAttribute('aria-orientation')).toBe('vertical')

    const firstInputs = groups[0]!.querySelectorAll<HTMLInputElement>('input[type="radio"]')
    const secondInputs = groups[1]!.querySelectorAll<HTMLInputElement>('input[type="radio"]')
    expect(firstInputs[0]!.name).toBeTruthy()
    expect(firstInputs[0]!.name).toBe(firstInputs[1]!.name)
    expect(secondInputs[0]!.name).toBeTruthy()
    expect(secondInputs[0]!.name).toBe(secondInputs[1]!.name)
    expect(firstInputs[0]!.name).not.toBe(secondInputs[0]!.name)
  })
})
