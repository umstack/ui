# MentionField, FilterBuilder, and the domain pickers

`MentionField`, `FilterBuilder`, `CountryPicker`, `LanguagePicker`, `TimeZonePicker`, `CurrencyPicker`, and `EmojiPicker` are available in every adapter from the main export and their own subpaths. The generated guides have one example per framework: [mention field](mention-field/AGENTS.md), [filter builder](filter-builder/AGENTS.md), [country](country-picker/AGENTS.md), [language](language-picker/AGENTS.md), [time zone](time-zone-picker/AGENTS.md), [currency](currency-picker/AGENTS.md), [emoji](emoji-picker/AGENTS.md). The reasons behind the rules are in the [decision record](../decisions/2026-12-25-pickers.md).

`value` is controlled and `defaultValue` is not. Web Components have no controlled mode: read or assign `.value`, and listen for `um-value-change`. All of them submit through a native form field and support `required`, `disabled`, `readOnly`, and form reset. All built-in text is English: pass `labels` to translate it (a property in Web Components).

## Country, language, time zone, and currency

They submit standard codes: `UA`, `uk` or `en-GB`, `Europe/Kyiv`, `UAH`. `locale` sets the language of the names and the sorting. `preferred` puts codes first, and `countries`, `languages`, `timeZones`, and `currencies` limit the list.

- The search ignores case, apostrophes, and the wrong keyboard layout. It finds codes, names in the page language and in English, and everyday words such as `грн`. Time zones are also found by offset: `+2`, `UTC+02:00`.
- A value that is not in the list is shown as it is and submitted. It does not block the form.
- Old zone names such as `Europe/Kiev` become the current ones.
- The time in the time zone list changes at the full minute while the list is open. Pass `now` for a fixed time. The server HTML has no time without it.

City names need a table, because browsers do not have them:

```ts
import { ukrainianTimeZoneCities } from '@umstack/core/time-zone-cities-uk'

// <TimeZonePicker locale="uk" cityNames={ukrainianTimeZoneCities} />
```

## FilterBuilder

The value is a `FilterGroup`: conditions and nested groups joined with AND or OR. Use the functions of `@umstack/core` with it.

```ts
import { createFilterPredicate, formatFilterSummary, parseFilterGroup, serializeFilterGroup } from '@umstack/core'

const visible = courses.filter(createFilterPredicate(group, fields, { timeZone: 'Europe/Kyiv' }))
const saved = serializeFilterGroup(group)
const restored = parseFilterGroup(saved)
```

- Unfinished and invalid conditions do not filter anything.
- `parseFilterGroup` returns `undefined` when any part cannot be read, because a filter with a missing condition shows more records. Pass `onSkip` to keep the rest and learn what was left out.
- Dates compare by calendar day in `timeZone`.
- A filter from the browser is user input. Check the field names and operators on the server before you build a query from it.

## MentionField

`items` are the people the field knows. `loadItems` asks a server while the user types:

```ts
async function loadItems(query: string, { signal }: { signal: AbortSignal }) {
  const response = await fetch(`/api/people?q=${encodeURIComponent(query)}`, { signal })
  if (!response.ok) throw new Error('People search failed')
  return response.json()
}
```

Its answer is shown without another filter. Pass the people of a stored text in `items` too, so that the field recognizes them. `mentionsName` submits the mentions as JSON next to the text.

- `triggers` adds other characters, such as `#`. An item with a `trigger` is offered only after that one. `allowSpaces` lets people type a full name.
- Backspace removes a finished mention as a whole. Undo returns it.
- The value is plain text. When you show it, create text nodes and links from the positions that `extractMentions` returns, not HTML from the string.

## EmojiPicker

The set has 104 common emojis with English and Ukrainian names. Pass `emojis` to use another one. `inline` shows the panel on the page instead of in a popup. `recentStorageKey` (`recent-storage-key` in Web Components) remembers the recently used emojis in the browser; nothing is stored without it.
