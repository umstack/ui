import { createRoot } from '@remix-run/component'
import type { RemixNode } from '@remix-run/component'
import { countryPickerContract } from '../../../core/test-support/country-picker-contract.js'
import { currencyPickerContract } from '../../../core/test-support/currency-picker-contract.js'
import { emojiPickerContract } from '../../../core/test-support/emoji-picker-contract.js'
import { filterBuilderContract } from '../../../core/test-support/filter-builder-contract.js'
import { languagePickerContract } from '../../../core/test-support/language-picker-contract.js'
import { mentionFieldContract } from '../../../core/test-support/mention-field-contract.js'
import { timeZonePickerContract } from '../../../core/test-support/time-zone-picker-contract.js'
import { CountryPicker } from '../country-picker.js'
import { CurrencyPicker } from '../currency-picker.js'
import { EmojiPicker } from '../emoji-picker.js'
import { FilterBuilder } from '../filter-builder.js'
import { LanguagePicker } from '../language-picker.js'
import { MentionField } from '../mention-field.js'
import { TimeZonePicker } from '../time-zone-picker.js'

function mountRemix<TProps>(renderNode: (props: TProps) => RemixNode) {
  return (host: HTMLElement, initial: TProps) => {
    const root = createRoot(host)
    const update = (props: TProps) => {
      root.render(<form>{renderNode(props)}</form>)
      root.flush()
    }
    update(initial)
    return {
      update,
      flush: async () => { await Promise.resolve(); root.flush() },
      destroy: () => root.dispose(),
    }
  }
}

countryPickerContract('Remix', mountRemix(props => <CountryPicker {...props} />))
languagePickerContract('Remix', mountRemix(props => <LanguagePicker {...props} />))
timeZonePickerContract('Remix', mountRemix(props => <TimeZonePicker {...props} />))
currencyPickerContract('Remix', mountRemix(props => <CurrencyPicker {...props} />))
mentionFieldContract('Remix', mountRemix(props => <MentionField {...props} />))
filterBuilderContract('Remix', mountRemix(props => <FilterBuilder {...props} />))
emojiPickerContract('Remix', mountRemix(props => <EmojiPicker {...props} />))
