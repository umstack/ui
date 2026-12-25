import { createApp, createSSRApp, h, nextTick, ref, type Component } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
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

function makeMount<P extends object>(Comp: Component) {
  return (host: HTMLElement, initial: P) => {
    const current = ref<Record<string, unknown>>({ ...(initial as Record<string, unknown>) })
    const app = createApp({ render: () => h('form', [h(Comp, current.value)]) })
    app.mount(host)
    return {
      async update(next: P) {
        current.value = { ...(next as Record<string, unknown>) }
        await nextTick()
      },
      flush: async () => {
        await nextTick()
        await nextTick()
      },
      destroy: () => app.unmount(),
    }
  }
}

passwordFieldContract('Vue', makeMount(PasswordField))
choiceCardsContract('Vue', makeMount(ChoiceCards))
surveyGridContract('Vue', makeMount(SurveyGrid))
ratingContract('Vue', makeMount(Rating))
unitFieldContract('Vue', makeMount(UnitField))
ukrainianNameFieldContract('Vue', makeMount(UkrainianNameField))
addressFieldContract('Vue', makeMount(AddressField))
consentFieldContract('Vue', makeMount(ConsentField))
slugFieldContract('Vue', makeMount(SlugField))

it('renders form-basics components on the server', async () => {
  const html = await renderToString(createSSRApp({ render: () => h(SlugField, { source: 'Київ 2026' }) }))
  expect(html).toContain('value="kyiv-2026"')
})
