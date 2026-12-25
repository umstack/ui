import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal, type Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import type { AddressValue, ConsentRecord, UkrainianNameValue } from '@umstack/core'
import { addressFieldContract, type AddressFieldContractProps } from '../../core/test-support/address-field-contract.js'
import { choiceCardsContract, type ChoiceCardsContractProps } from '../../core/test-support/choice-cards-contract.js'
import { consentFieldContract, type ConsentFieldContractProps } from '../../core/test-support/consent-field-contract.js'
import { passwordFieldContract, type PasswordFieldContractProps } from '../../core/test-support/password-field-contract.js'
import { ratingContract, type RatingContractProps } from '../../core/test-support/rating-contract.js'
import { slugFieldContract, type SlugFieldContractProps } from '../../core/test-support/slug-field-contract.js'
import { surveyGridContract, type SurveyGridContractProps } from '../../core/test-support/survey-grid-contract.js'
import { ukrainianNameFieldContract, type UkrainianNameFieldContractProps } from '../../core/test-support/ukrainian-name-field-contract.js'
import { unitFieldContract, type UnitFieldContractProps } from '../../core/test-support/unit-field-contract.js'
import { UmAddressField } from '../dist/address-field.js'
import { UmChoiceCards } from '../dist/choice-cards.js'
import { UmConsentField } from '../dist/consent-field.js'
import { UmPasswordField } from '../dist/password-field.js'
import { UmRating } from '../dist/rating.js'
import { UmSlugField } from '../dist/slug-field.js'
import { UmSurveyGrid } from '../dist/survey-grid.js'
import { UmUkrainianNameField } from '../dist/ukrainian-name-field.js'
import { UmUnitField } from '../dist/unit-field.js'

function makeMount<P, H extends { props: { set(v: P): void } }>(Host: Type<H>) {
  return async (host: HTMLElement, initial: P) => {
    const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
    const ref = createComponent(Host, { environmentInjector: app.injector, hostElement: host })
    ref.instance.props.set(initial)
    app.attachView(ref.hostView)
    const flush = async () => {
      app.tick()
      await Promise.resolve()
      app.tick()
    }
    return {
      async update(next: P) {
        ref.instance.props.set(next)
        await flush()
      },
      flush,
      destroy() {
        ref.destroy()
        app.destroy()
      },
    }
  }
}

class PasswordHost {
  readonly props = signal<PasswordFieldContractProps>({})
  onValueChange(v: string) { this.props().onValueChange?.(v) }
}
Component({
  standalone: true,
  imports: [UmPasswordField],
  template: `<form><um-password-field [value]="props().value" [defaultValue]="props().defaultValue" [purpose]="props().purpose" [autocomplete]="props().autocomplete" [rules]="props().rules" [minLength]="props().minLength" [maxLength]="props().maxLength" [labels]="props().labels" [required]="props().required" [disabled]="props().disabled" [readOnly]="props().readOnly" [name]="props().name" [placeholder]="props().placeholder" [label]="props().label" [description]="props().description" [errorMessage]="props().errorMessage" [validationBehavior]="props().validationBehavior" (valueChange)="onValueChange($event)" /></form>`,
})(PasswordHost)

class ChoiceCardsHost {
  readonly props = signal<ChoiceCardsContractProps>({ options: [] })
  onValueChange(v: string[]) { this.props().onValueChange?.(v) }
}
Component({
  standalone: true,
  imports: [UmChoiceCards],
  template: `<form><um-choice-cards [options]="props().options" [selectionMode]="props().selectionMode" [value]="props().value" [defaultValue]="props().defaultValue" [name]="props().name" [labels]="props().labels" [required]="props().required" [disabled]="props().disabled" [readOnly]="props().readOnly" [label]="props().label" [description]="props().description" [errorMessage]="props().errorMessage" [validationBehavior]="props().validationBehavior" (valueChange)="onValueChange($event)" /></form>`,
})(ChoiceCardsHost)

class SurveyGridHost {
  readonly props = signal<SurveyGridContractProps>({ questions: [], scale: [] })
  onValueChange(v: Record<string, string>) { this.props().onValueChange?.(v) }
}
Component({
  standalone: true,
  imports: [UmSurveyGrid],
  template: `<form><um-survey-grid [questions]="props().questions" [scale]="props().scale" [value]="props().value" [defaultValue]="props().defaultValue" [name]="props().name" [labels]="props().labels" [required]="props().required" [disabled]="props().disabled" [readOnly]="props().readOnly" [label]="props().label" [description]="props().description" [errorMessage]="props().errorMessage" [validationBehavior]="props().validationBehavior" (valueChange)="onValueChange($event)" /></form>`,
})(SurveyGridHost)

class RatingHost {
  readonly props = signal<RatingContractProps>({})
  onValueChange(v: number | null) { this.props().onValueChange?.(v) }
}
Component({
  standalone: true,
  imports: [UmRating],
  template: `<form><um-rating [value]="props().value" [defaultValue]="props().defaultValue" [max]="props().max" [variant]="props().variant" [allowClear]="props().allowClear" [name]="props().name" [labels]="props().labels" [required]="props().required" [disabled]="props().disabled" [readOnly]="props().readOnly" [label]="props().label" [description]="props().description" [errorMessage]="props().errorMessage" [validationBehavior]="props().validationBehavior" (valueChange)="onValueChange($event)" /></form>`,
})(RatingHost)

class UnitHost {
  readonly props = signal<UnitFieldContractProps>({})
  onValueChange(v: string) { this.props().onValueChange?.(v) }
  onUnitChange(v: string) { this.props().onUnitChange?.(v) }
}
Component({
  standalone: true,
  imports: [UmUnitField],
  template: `<form><um-unit-field [value]="props().value" [defaultValue]="props().defaultValue" [unit]="props().unit" [defaultUnit]="props().defaultUnit" [unitSymbol]="props().unitSymbol" [unitLabel]="props().unitLabel" [units]="props().units" [min]="props().min" [max]="props().max" [step]="props().step" [allowNegative]="props().allowNegative" [labels]="props().labels" [required]="props().required" [disabled]="props().disabled" [readOnly]="props().readOnly" [name]="props().name" [unitName]="props().unitName" [placeholder]="props().placeholder" [label]="props().label" [description]="props().description" [errorMessage]="props().errorMessage" [validationBehavior]="props().validationBehavior" (valueChange)="onValueChange($event)" (unitChange)="onUnitChange($event)" /></form>`,
})(UnitHost)

class UkNameHost {
  readonly props = signal<UkrainianNameFieldContractProps>({})
  onValueChange(v: UkrainianNameValue) { this.props().onValueChange?.(v) }
}
Component({
  standalone: true,
  imports: [UmUkrainianNameField],
  template: `<form><um-ukrainian-name-field [value]="props().value" [defaultValue]="props().defaultValue" [name]="props().name" [patronymicRequired]="props().patronymicRequired" [labels]="props().labels" [required]="props().required" [disabled]="props().disabled" [readOnly]="props().readOnly" [label]="props().label" [description]="props().description" [errorMessage]="props().errorMessage" [validationBehavior]="props().validationBehavior" (valueChange)="onValueChange($event)" /></form>`,
})(UkNameHost)

class AddressHost {
  readonly props = signal<AddressFieldContractProps>({})
  onValueChange(v: AddressValue) { this.props().onValueChange?.(v) }
}
Component({
  standalone: true,
  imports: [UmAddressField],
  template: `<form><um-address-field [value]="props().value" [defaultValue]="props().defaultValue" [name]="props().name" [autocompleteSection]="props().autocompleteSection" [postcodePattern]="props().postcodePattern" [labels]="props().labels" [required]="props().required" [disabled]="props().disabled" [readOnly]="props().readOnly" [label]="props().label" [description]="props().description" [errorMessage]="props().errorMessage" [validationBehavior]="props().validationBehavior" (valueChange)="onValueChange($event)" /></form>`,
})(AddressHost)

class ConsentHost {
  readonly props = signal<ConsentFieldContractProps>({ text: '', version: '' })
  onConsentChange(v: ConsentRecord) { this.props().onConsentChange?.(v) }
}
Component({
  standalone: true,
  imports: [UmConsentField],
  template: `<form><um-consent-field [text]="props().text" [version]="props().version" [name]="props().name" [versionName]="props().versionName" [hashName]="props().hashName" [value]="props().value" [required]="props().required" [disabled]="props().disabled" [readOnly]="props().readOnly" [labels]="props().labels" [description]="props().description" [errorMessage]="props().errorMessage" [validationBehavior]="props().validationBehavior" (consentChange)="onConsentChange($event)" /></form>`,
})(ConsentHost)

class SlugHost {
  readonly props = signal<SlugFieldContractProps>({})
  onValueChange(v: string) { this.props().onValueChange?.(v) }
}
Component({
  standalone: true,
  imports: [UmSlugField],
  template: `<form><um-slug-field [value]="props().value" [defaultValue]="props().defaultValue" [source]="props().source" [prefix]="props().prefix" [maxLength]="props().maxLength" [labels]="props().labels" [required]="props().required" [disabled]="props().disabled" [readOnly]="props().readOnly" [name]="props().name" [placeholder]="props().placeholder" [label]="props().label" [description]="props().description" [errorMessage]="props().errorMessage" [validationBehavior]="props().validationBehavior" (valueChange)="onValueChange($event)" /></form>`,
})(SlugHost)

passwordFieldContract('Angular', makeMount(PasswordHost))
choiceCardsContract('Angular', makeMount(ChoiceCardsHost))
surveyGridContract('Angular', makeMount(SurveyGridHost))
ratingContract('Angular', makeMount(RatingHost))
unitFieldContract('Angular', makeMount(UnitHost))
ukrainianNameFieldContract('Angular', makeMount(UkNameHost))
addressFieldContract('Angular', makeMount(AddressHost))
consentFieldContract('Angular', makeMount(ConsentHost))
slugFieldContract('Angular', makeMount(SlugHost))
