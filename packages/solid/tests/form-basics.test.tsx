import { createSignal, flush } from 'solid-js'
import { render, type JSX } from '@solidjs/web'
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

function makeMount<P extends object>(Comp: (props: Record<string, unknown>) => JSX.Element) {
  return (host: HTMLElement, initial: P) => {
    const [props, setProps] = createSignal<Record<string, unknown>>({ ...(initial as Record<string, unknown>) })
    const destroy = render(() => <form><Comp {...props()} /></form>, host)
    const settle = async () => {
      flush()
      await Promise.resolve()
      flush()
    }
    return {
      update: async (next: P) => {
        setProps(() => ({ ...(next as Record<string, unknown>) }))
        await settle()
      },
      flush: settle,
      destroy,
    }
  }
}

passwordFieldContract('Solid', makeMount(PasswordField as never))
choiceCardsContract('Solid', makeMount(ChoiceCards as never))
surveyGridContract('Solid', makeMount(SurveyGrid as never))
ratingContract('Solid', makeMount(Rating as never))
unitFieldContract('Solid', makeMount(UnitField as never))
ukrainianNameFieldContract('Solid', makeMount(UkrainianNameField as never))
addressFieldContract('Solid', makeMount(AddressField as never))
consentFieldContract('Solid', makeMount(ConsentField as never))
slugFieldContract('Solid', makeMount(SlugField as never))
