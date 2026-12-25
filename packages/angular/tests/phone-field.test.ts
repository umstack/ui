import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { phoneFieldContract } from '../../core/test-support/phone-field-contract.js'
import type { PhoneFieldContractProps } from '../../core/test-support/phone-field-contract.js'
import { UmPhoneField } from '../dist/phone-field.js'

class PhoneFieldHost {
  readonly props = signal<PhoneFieldContractProps>({})
  onValueChange(value: string): void {
    this.props().onValueChange?.(value)
  }
  onCountryChange(country: string | undefined): void {
    this.props().onCountryChange?.(country)
  }
}
Component({
  standalone: true,
  imports: [UmPhoneField],
  template: `
    <form>
      <um-phone-field
        [value]="props().value"
        [defaultValue]="props().defaultValue"
        [defaultCountry]="props().defaultCountry"
        [countries]="props().countries"
        [locale]="props().locale"
        [validate]="props().validate"
        [labels]="props().labels"
        [required]="props().required"
        [disabled]="props().disabled"
        [readOnly]="props().readOnly"
        [name]="props().name"
        [placeholder]="props().placeholder"
        [label]="props().label"
        [description]="props().description"
        [errorMessage]="props().errorMessage"
        [validationBehavior]="props().validationBehavior"
        (valueChange)="onValueChange($event)"
        (countryChange)="onCountryChange($event)"
      />
    </form>
  `,
})(PhoneFieldHost)

phoneFieldContract('Angular', async (host, initial) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(PhoneFieldHost, { environmentInjector: app.injector, hostElement: host })
  ref.instance.props.set(initial)
  app.attachView(ref.hostView)
  const flush = async () => {
    app.tick()
    await Promise.resolve()
    app.tick()
  }
  return {
    async update(next) {
      ref.instance.props.set(next)
      await flush()
    },
    flush,
    destroy() {
      ref.destroy()
      app.destroy()
    },
  }
})
