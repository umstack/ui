import { flushSync, mount, tick, unmount, type Component } from 'svelte'
import { addressFieldContract } from '../../core/test-support/address-field-contract.js'
import { choiceCardsContract } from '../../core/test-support/choice-cards-contract.js'
import { consentFieldContract } from '../../core/test-support/consent-field-contract.js'
import { passwordFieldContract } from '../../core/test-support/password-field-contract.js'
import { ratingContract } from '../../core/test-support/rating-contract.js'
import { slugFieldContract } from '../../core/test-support/slug-field-contract.js'
import { surveyGridContract } from '../../core/test-support/survey-grid-contract.js'
import { ukrainianNameFieldContract } from '../../core/test-support/ukrainian-name-field-contract.js'
import { unitFieldContract } from '../../core/test-support/unit-field-contract.js'
import { AddressField } from '../src/address-field.js'
import { ChoiceCards } from '../src/choice-cards.js'
import { ConsentField } from '../src/consent-field.js'
import { PasswordField } from '../src/password-field.js'
import { Rating } from '../src/rating.js'
import { SlugField } from '../src/slug-field.js'
import { SurveyGrid } from '../src/survey-grid.js'
import { UkrainianNameField } from '../src/ukrainian-name-field.js'
import { UnitField } from '../src/unit-field.js'
import Harness from './FormBasicsHarness.svelte'

function makeMount<P extends object>(Comp: Component<any>) {
  return (host: HTMLElement, initial: P) => {
    const app = mount(Harness, { target: host, props: { Comp, initial: initial as Record<string, unknown> } })
    const flush = async () => {
      flushSync()
      await tick()
      flushSync()
    }
    return {
      update: async (next: P) => {
        app.update(next as Record<string, unknown>)
        await flush()
      },
      flush,
      destroy: () => unmount(app),
    }
  }
}

passwordFieldContract('Svelte', makeMount(PasswordField))
choiceCardsContract('Svelte', makeMount(ChoiceCards))
surveyGridContract('Svelte', makeMount(SurveyGrid))
ratingContract('Svelte', makeMount(Rating))
unitFieldContract('Svelte', makeMount(UnitField))
ukrainianNameFieldContract('Svelte', makeMount(UkrainianNameField))
addressFieldContract('Svelte', makeMount(AddressField))
consentFieldContract('Svelte', makeMount(ConsentField))
slugFieldContract('Svelte', makeMount(SlugField))
