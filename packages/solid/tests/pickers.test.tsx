import { createSignal, flush } from 'solid-js'
import { render, type JSX } from '@solidjs/web'
import { countryPickerContract } from '../../core/test-support/country-picker-contract.js'
import { currencyPickerContract } from '../../core/test-support/currency-picker-contract.js'
import { emojiPickerContract } from '../../core/test-support/emoji-picker-contract.js'
import { filterBuilderContract } from '../../core/test-support/filter-builder-contract.js'
import { languagePickerContract } from '../../core/test-support/language-picker-contract.js'
import { mentionFieldContract } from '../../core/test-support/mention-field-contract.js'
import { timeZonePickerContract } from '../../core/test-support/time-zone-picker-contract.js'
import { CountryPicker } from '../src/country-picker.js'
import { CurrencyPicker } from '../src/currency-picker.js'
import { EmojiPicker } from '../src/emoji-picker.js'
import { FilterBuilder } from '../src/filter-builder.js'
import { LanguagePicker } from '../src/language-picker.js'
import { MentionField } from '../src/mention-field.js'
import { TimeZonePicker } from '../src/time-zone-picker.js'

function mountSolid<TProps extends object>(Component: (props: TProps) => JSX.Element) {
  return (host: HTMLElement, initial: TProps) => {
    const [box, setBox] = createSignal({ props: { ...initial } })
    const destroy = render(() => <form><Component {...box().props} /></form>, host)
    const settle = async () => {
      flush()
      await Promise.resolve()
      flush()
    }
    return {
      update: async (next: TProps) => {
        setBox({ props: { ...next } })
        await settle()
      },
      flush: settle,
      destroy,
    }
  }
}

countryPickerContract('Solid', mountSolid(CountryPicker))
languagePickerContract('Solid', mountSolid(LanguagePicker))
timeZonePickerContract('Solid', mountSolid(TimeZonePicker))
currencyPickerContract('Solid', mountSolid(CurrencyPicker))
mentionFieldContract('Solid', mountSolid(MentionField))
filterBuilderContract('Solid', mountSolid(FilterBuilder))
emojiPickerContract('Solid', mountSolid(EmojiPicker))
