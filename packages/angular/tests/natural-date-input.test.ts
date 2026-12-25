import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { naturalDateInputContract } from '../../core/test-support/natural-date-input-contract.js'
import type { NaturalDateInputContractProps } from '../../core/test-support/natural-date-input-contract.js'
import { UmNaturalDateInput } from '../dist/natural-date-input.js'

class NaturalDateInputHost {
  readonly props = signal<NaturalDateInputContractProps>({})
  onValueChange(value: string): void {
    this.props().onValueChange?.(value)
  }
}
Component({
  standalone: true,
  imports: [UmNaturalDateInput],
  template: `
    <form>
      <um-natural-date-input
        [value]="props().value"
        [defaultValue]="props().defaultValue"
        [locale]="props().locale"
        [referenceDate]="props().referenceDate"
        [preferFuture]="props().preferFuture"
        [min]="props().min"
        [max]="props().max"
        [unavailableDates]="props().unavailableDates"
        [isDateUnavailable]="props().isDateUnavailable"
        [clearable]="props().clearable"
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
      />
    </form>
  `,
})(NaturalDateInputHost)

naturalDateInputContract('Angular', async (host, initial) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(NaturalDateInputHost, { environmentInjector: app.injector, hostElement: host })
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
