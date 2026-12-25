import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { moneyFieldContract } from '../../core/test-support/money-field-contract.js'
import type { MoneyFieldContractProps } from '../../core/test-support/money-field-contract.js'
import { UmMoneyField } from '../dist/money-field.js'

class MoneyFieldHost {
  readonly props = signal<MoneyFieldContractProps>({})
  onValueChange(value: string): void {
    this.props().onValueChange?.(value)
  }
  onCurrencyChange(currency: string): void {
    this.props().onCurrencyChange?.(currency)
  }
}
Component({
  standalone: true,
  imports: [UmMoneyField],
  template: `
    <form>
      <um-money-field
        [value]="props().value"
        [defaultValue]="props().defaultValue"
        [currency]="props().currency"
        [defaultCurrency]="props().defaultCurrency"
        [currencies]="props().currencies"
        [locale]="props().locale"
        [min]="props().min"
        [max]="props().max"
        [step]="props().step"
        [allowNegative]="props().allowNegative"
        [currencyName]="props().currencyName"
        [hideStepper]="props().hideStepper"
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
        (currencyChange)="onCurrencyChange($event)"
      />
    </form>
  `,
})(MoneyFieldHost)

moneyFieldContract('Angular', async (host, initial) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(MoneyFieldHost, { environmentInjector: app.injector, hostElement: host })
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
