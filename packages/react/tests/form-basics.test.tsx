import { act, StrictMode, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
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

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

function makeMount<P extends object>(Comp: ComponentType<P>) {
  return async (host: HTMLElement, initial: P) => {
    const root = createRoot(host)
    const update = (props: P) => runAct(async () => {
      root.render(<StrictMode><form><Comp {...props} /></form></StrictMode>)
    })
    await update(initial)
    return {
      update,
      flush: () => runAct(async () => { await Promise.resolve() }),
      destroy: () => runAct(async () => { root.unmount() }),
    }
  }
}

passwordFieldContract('React', makeMount(PasswordField))
choiceCardsContract('React', makeMount(ChoiceCards))
surveyGridContract('React', makeMount(SurveyGrid))
ratingContract('React', makeMount(Rating))
unitFieldContract('React', makeMount(UnitField))
ukrainianNameFieldContract('React', makeMount(UkrainianNameField))
addressFieldContract('React', makeMount(AddressField))
consentFieldContract('React', makeMount(ConsentField))
slugFieldContract('React', makeMount(SlugField))

it('renders form-basics components cleanly on the server', () => {
  expect(renderToString(<PasswordField label="Password" purpose="new-password" />)).toContain('autoComplete="new-password"')
  expect(renderToString(<ConsentField text="Policy" version="v1" />)).toContain('Version v1')
  expect(renderToString(<SlugField source="Київ 2026" />)).toContain('value="kyiv-2026"')
})
