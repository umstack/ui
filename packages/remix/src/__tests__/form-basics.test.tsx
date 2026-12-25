import { createRoot, type Handle, type RemixNode } from '@remix-run/component'
import { addressFieldContract } from '../../../core/test-support/address-field-contract.js'
import { choiceCardsContract } from '../../../core/test-support/choice-cards-contract.js'
import { consentFieldContract } from '../../../core/test-support/consent-field-contract.js'
import { passwordFieldContract } from '../../../core/test-support/password-field-contract.js'
import { ratingContract } from '../../../core/test-support/rating-contract.js'
import { slugFieldContract } from '../../../core/test-support/slug-field-contract.js'
import { surveyGridContract } from '../../../core/test-support/survey-grid-contract.js'
import { ukrainianNameFieldContract } from '../../../core/test-support/ukrainian-name-field-contract.js'
import { unitFieldContract } from '../../../core/test-support/unit-field-contract.js'
import { AddressField } from '../address-field.js'
import { ChoiceCards } from '../choice-cards.js'
import { ConsentField } from '../consent-field.js'
import { PasswordField } from '../password-field.js'
import { Rating } from '../rating.js'
import { SlugField } from '../slug-field.js'
import { SurveyGrid } from '../survey-grid.js'
import { UkrainianNameField } from '../ukrainian-name-field.js'
import { UnitField } from '../unit-field.js'

function makeMount<P extends object>(Comp: (handle: never) => () => unknown) {
  return (host: HTMLElement, initial: P) => {
    const root = createRoot(host)
    const renderComp = (props: P) => {
      const Tag = Comp as unknown as (handle: Handle<Record<string, unknown>>) => () => RemixNode
      root.render(<form><Tag {...(props as unknown as Record<string, unknown>)} /></form>)
      root.flush()
    }
    renderComp(initial)
    return {
      update: renderComp,
      flush: async () => { await Promise.resolve(); root.flush() },
      destroy: () => root.dispose(),
    }
  }
}

passwordFieldContract('Remix', makeMount(PasswordField as never))
choiceCardsContract('Remix', makeMount(ChoiceCards as never))
surveyGridContract('Remix', makeMount(SurveyGrid as never))
ratingContract('Remix', makeMount(Rating as never))
unitFieldContract('Remix', makeMount(UnitField as never))
ukrainianNameFieldContract('Remix', makeMount(UkrainianNameField as never))
addressFieldContract('Remix', makeMount(AddressField as never))
consentFieldContract('Remix', makeMount(ConsentField as never))
slugFieldContract('Remix', makeMount(SlugField as never))
