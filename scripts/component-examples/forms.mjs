const cityItems = "[{ value: 'kyiv', label: 'Kyiv' }, { value: 'lviv', label: 'Lviv' }]"
const cityJson = '[{"value":"kyiv","label":"Kyiv"},{"value":"lviv","label":"Lviv"}]'

const studentItems = "[{ value: 'anna', label: 'Anna' }, { value: 'bohdan', label: 'Bohdan' }, { value: 'clara', label: 'Clara', disabled: true }]"
const studentJson = '[{"value":"anna","label":"Anna"},{"value":"bohdan","label":"Bohdan"},{"value":"clara","label":"Clara","disabled":true}]'

export const examples = [
  {
    components: ['input'],
    notes: 'Give the field a visible label and a form name. Put the expected format in the field type and keep supporting instructions in the description.',
    markup: '<Input type="email" autocomplete="email" label="Work email" name="email" required></Input>',
    variants: {
      remix: `<Input label="Work email" name="email" required
  setup={{ type: 'email', autoComplete: 'email' }}></Input>`,
      vue: '<Input type="email" autoComplete="email" label="Work email" name="email" required></Input>',
      svelte: '<Input type="email" autoComplete="email" label="Work email" name="email" required></Input>',
    },
  },
  {
    components: ['textarea'],
    notes: 'Use a visible label and allow the native textarea to keep the draft and selection while help or errors change. The name identifies the value in FormData.',
    markup: '<Textarea label="Feedback" name="feedback" description="Include the course and lesson." required></Textarea>',
  },
  {
    components: ['number-input'],
    notes: 'Choose bounds and step for the domain and retain the field text during partial numeric edits. The form and legacy adapter callbacks expose the field value as a string.',
    markup: '<NumberInput label="Credits" name="credits" min={1} max={30} step={1} required></NumberInput>',
  },
  {
    components: ['checkbox'],
    notes: 'Use child content for the native checkbox label. An unchecked or disabled checkbox contributes no form entry. The value specifies what to submit when checked.',
    markup: '<Checkbox name="subscribe" value="weekly">Send weekly course updates</Checkbox>',
  },
  {
    components: ['checkbox-group'],
    notes: 'Use a group label and distinct child values. Read repeated form entries with FormData.getAll. When the group is required, at least one enabled option must be selected.',
    markup: `<CheckboxGroup label="Destinations" name="destinations" required>
  <Checkbox value="kyiv">Kyiv</Checkbox>
  <Checkbox value="lviv">Lviv</Checkbox>
</CheckboxGroup>`,
  },
  {
    components: ['radio-group', 'radio'],
    notes: 'Name the group, give each choice visible text and a distinct value, and set the form field name on the group. Arrow keys use the browser’s native single-selection behavior.',
    markup: `<RadioGroup aria-label="Class format" name="format" required>
  <Radio value="online">Online</Radio>
  <Radio value="in-person">In person</Radio>
</RadioGroup>`,
  },
  {
    components: ['switch'],
    notes: 'Use a stable label that describes the preference in either state. The native checked state drives the on/off announcement and form participation.',
    markup: '<Switch name="notifications" value="enabled">Course notifications</Switch>',
  },
  {
    components: ['slider'],
    notes: 'Make the range meaningful through its label, bounds, and step. Keep the native range input operable with arrow keys and pointer input.',
    markup: '<Slider label="Study hours per week" name="hours" min={1} max={20} step={1}></Slider>',
  },
  {
    components: ['select'],
    notes: 'Use a visible label, keep the prompt distinct from the option labels, and submit stable option values. Associate external instructions with aria-describedby so they can be read alongside field feedback.',
    markup: `<Select label="Campus" name="campus" placeholder="Choose a campus" required
  options={${cityItems}}></Select>`,
    variants: {
      web: `<Select label="Campus" name="campus" placeholder="Choose a campus" required
  options='${cityJson}'></Select>`,
    },
  },
  {
    components: ['autocomplete'],
    notes: 'Supply stable option values and meaningful labels. Keep options free of nested interactive elements so the combobox can manage keyboard navigation and focus.',
    markup: `<Autocomplete label="Home city" name="city" items={${cityItems}}></Autocomplete>`,
    variants: {
      web: `<Autocomplete label="Home city" name="city" items='${cityJson}'></Autocomplete>`,
    },
  },
  {
    components: ['multi-autocomplete'],
    notes: 'Use a distinct field name and stable option values. Read the selected destinations with FormData.getAll, and let the component manage focus when a selected tag is removed.',
    markup: `<MultiAutocomplete label="Destinations" name="destinations" items={${cityItems}}></MultiAutocomplete>`,
    variants: {
      web: `<MultiAutocomplete label="Destinations" name="destinations" items='${cityJson}'></MultiAutocomplete>`,
    },
  },
  {
    components: ['input-otp'],
    notes: 'Use the length specified by the verification flow. Cell 0 accepts the full code length so one-time-code autofill distributes across cells while remaining cells keep maxlength 1. Preserve paste, per-digit labels, and completion callbacks/events (onComplete in Remix/React/Svelte, @complete in Vue, um-complete in Web).',
    markup: '<InputOTP length={6}></InputOTP>',
  },
  {
    components: ['calendar'],
    notes: 'Name the calendar for its purpose. ISO dates identify values, while the locale controls the displayed month, weekdays, and numbers. Use DateInput or DatePicker when the form needs to submit a value.',
    markup: '<Calendar label="Travel dates" defaultValue="2026-09-15" locale="en-US"></Calendar>',
  },
  {
    components: ['color-picker'],
    notes: 'Give the field a visible label and a form name. The form submits canonical hex, whatever notation the user types. Label the swatches so their names are announced, and pass translated labels when the page is not in English.',
    markup: `<ColorPicker label="Course color" name="accent" defaultValue="#006fee" required
  swatches={[{ value: '#006fee', label: 'Blue' }, { value: '#17c964', label: 'Green' }]}></ColorPicker>`,
    variants: {
      web: `<ColorPicker label="Course color" name="accent" defaultValue="#006fee" required
  swatches='[{"value":"#006fee","label":"Blue"},{"value":"#17c964","label":"Green"}]'></ColorPicker>`,
    },
  },
  {
    components: ['masked-input'],
    notes: 'Use it for codes with one fixed shape. Ready masks: edrpou, rnokpp, iban (Ukrainian), and date. The value and the submitted value are raw, without separators. A mask checks the shape only, so check digits, real dates, and existence stay with the application. Do not mask names, addresses, email, or free text. Use DateInput when people choose a date rather than copy one. Put the format in the description, not only in the placeholder.',
    markup: `<MaskedInput mask="edrpou" label="Код ЄДРПОУ" name="company" description="8 цифр" incompleteMessage="Введіть усі 8 цифр" required></MaskedInput>
<MaskedInput mask="rnokpp" label="РНОКПП" name="taxNumber" description="10 цифр"></MaskedInput>
<MaskedInput mask="iban" label="IBAN" name="account" description="29 символів, з UA або без"></MaskedInput>
<MaskedInput mask="date" label="Дата народження" name="birthDate" placeholder="ДД.ММ.РРРР"></MaskedInput>
<MaskedInput mask="@@ ######" label="Серія та номер паспорта" name="passport"></MaskedInput>`,
  },
  {
    components: ['signature-pad'],
    notes: 'Give the field a visible label and a form name. The form submits one SVG document for a drawn or a typed signature. Keep the text field: it is the equal way to sign for people who cannot draw. The result is a picture, not a qualified electronic signature, so do not use it where the law asks for one.',
    markup: '<SignaturePad label="Parent signature" name="signature" description="Draw or type your name." required></SignaturePad>',
  },
  {
    components: ['transfer-list'],
    notes: 'Give the field a visible label, and give every item a unique value. The form submits one field for each chosen value, in order. Use MultiAutocomplete for a few choices and TransferList when people compare two long lists or set an order. Pass translated labels when the page is not in English. See the [transfer list contract](../transfer-list.md).',
    markup: `<TransferList label="Course students" name="students" defaultValue={['anna']} reorderable required
  items={${studentItems}}></TransferList>`,
    variants: {
      web: `<TransferList label="Course students" name="students" defaultValue='["anna"]' reorderable required
  items='${studentJson}'></TransferList>`,
    },
  },
  {
    components: ['tree-select'],
    notes: 'Give the field a visible label and every item a value that is unique in the whole tree. With several choices, the form receives the highest fully ticked items: a ticked faculty is submitted as the faculty and not as its groups, so the server has to expand it. Set hasChildren and loadChildren to fetch a branch when it opens. See the [tree select contract](../tree-select.md).',
    markup: `<TreeSelect label="Audience" name="audience" selectionMode="multiple" searchable required
  items={[{ value: 'science', label: 'Science', children: [{ value: 'math', label: 'Mathematics' }] }]}></TreeSelect>`,
    variants: {
      web: `<TreeSelect label="Audience" name="audience" selection-mode="multiple" searchable required
  items='[{"value":"science","label":"Science","children":[{"value":"math","label":"Mathematics"}]}]'></TreeSelect>`,
    },
  },
  {
    components: ['phone-field'],
    notes: 'Give the field a visible label and a form name. The form submits one international number such as +380671234567, whatever the user types or pastes. Set `defaultCountry` when most users share a country, and pass `locale` and translated labels when the page is not in English. The built-in check covers only the number of digits, so verify the number on the server.',
    markup: '<PhoneField label="Contact phone" name="phone" defaultCountry="UA" required></PhoneField>',
  },
  {
    components: ['money-field'],
    notes: 'Set the locale of the page and the currency, or a list of currencies to choose from. The value and the form entry are an exact decimal string such as 1234.50. Send that string to the server, or convert it with toMinorUnits from @umstack/core; never parse it into a floating point number to calculate. Limits are decimal strings in the current currency, so update them when the currency changes. Amounts below zero need allowNegative or a negative min.',
    markup: `<MoneyField label="Course price" name="price" currencyName="currency" locale="uk-UA"
  currencies={['UAH', 'USD', 'EUR']} defaultValue="1234.50" min="0.01" required></MoneyField>`,
    variants: {
      web: `<MoneyField label="Course price" name="price" currencyName="currency" locale="uk-UA"
  currencies="UAH USD EUR" defaultValue="1234.50" min="0.01" required></MoneyField>`,
    },
  },
  {
    components: ['date-input'],
    notes: 'Set the expected locale and give the date field a name. The segments follow the locale, and the form submits an ISO date. Preserve keyboard access to each segment.',
    markup: '<DateInput label="Start date" name="startDate" locale="uk-UA" required></DateInput>',
  },
  {
    components: ['natural-date-input'],
    notes: 'Use NaturalDateInput when users type phrases such as "завтра", "вчора", "15 січня", or "tomorrow". The component previews the resolved date and ISO value before the user accepts it with Enter or the Accept button, and submits the canonical ISO date.',
    markup: '<NaturalDateInput label="Deadline" name="deadline" locale="uk-UA" placeholder="завтра, 15 січня…" clearable required></NaturalDateInput>',
  },
  {
    components: ['date-picker'],
    notes: 'Use ISO strings for dates and bounds. Give the field a persistent label and preserve the calendar’s keyboard dismissal and focus behavior. Check the adapter before using Web and Remix segmented-field features in another framework.',
    markup: '<DatePicker label="Booking date" name="booking" min="2026-09-10" max="2026-10-20" required></DatePicker>',
  },
  {
    components: ['search-input'],
    notes: 'Add a visible search label and a name so the query participates in form submission. Use the debounced search callback for suggestions and the immediate value callback if the UI needs to reflect edits as they occur.',
    markup: '<SearchInput label="Search courses" name="query" placeholder="Course title" debounceMs={250}></SearchInput>',
  },
  {
    components: ['upload'],
    notes: 'Use a named file field with a visible label and state which file types the app accepts. Keep the native browse and remove controls keyboard-accessible, and validate uploaded content on the receiving server.',
    markup: '<Upload label="Course outline" name="outline" description="Select a PDF." accept="application/pdf" required></Upload>',
  },
  {
    components: ['form'],
    notes: 'Keep inputs inside the native form and declare explicit submit and reset button types. Associate visible labels with all inputs. Use the adapter’s submit handler when the app needs to intercept native submission.',
    markup: `<Form aria-label="Course search">
  <label>Course title <input name="query" required /></label>
  <button type="submit">Search</button>
  <button type="reset">Reset</button>
</Form>`,
  },
  {
    components: ['mention-field'],
    notes: 'Give the field a visible label, a form name, and an optional mentionsName to submit the structured mentions JSON alongside the plain text. Pass loadItems to search people on a server while the user types. Email addresses and links do not open suggestions.',
    markup: `<MentionField label="Review comment" name="comment" mentionsName="mentions"
  items={[{ value: 'olena', label: 'Olena Koval', handle: 'olena.koval' }]} required></MentionField>`,
    variants: {
      web: `<MentionField label="Review comment" name="comment" mentions-name="mentions"
  items='[{"value":"olena","label":"Olena Koval","handle":"olena.koval"}]' required></MentionField>`,
    },
  },
  {
    components: ['filter-builder'],
    notes: 'Define typed fields (text, number, date, boolean, select) and combine FilterBuilder with the shared filter model helpers (createFilterPredicate, parseFilterGroup, serializeFilterGroup, formatFilterSummary) from @umstack/core. Unfinished conditions do not filter anything. parseFilterGroup refuses a filter that it cannot read completely, unless you pass onSkip.',
    markup: `<FilterBuilder label="Course filters" name="filters"
  fields={[{ name: 'title', label: 'Course title', type: 'text' }, { name: 'credits', label: 'Credits', type: 'number' }]}></FilterBuilder>`,
    variants: {
      web: `<FilterBuilder label="Course filters" name="filters"
  fields='[{"name":"title","label":"Course title","type":"text"},{"name":"credits","label":"Credits","type":"number"}]'></FilterBuilder>`,
    },
  },
  {
    components: ['country-picker'],
    notes: 'Submits canonical ISO 3166-1 alpha-2 codes such as UA. Use preferred to pin frequent countries at the top and locale to match the page language. A stored code that is not in the list is kept and shown as it is.',
    markup: `<CountryPicker label="Country" name="country" locale="uk"
  preferred={['UA', 'PL', 'DE']} defaultValue="UA" clearable required></CountryPicker>`,
    variants: {
      web: `<CountryPicker label="Country" name="country" locale="uk"
  preferred="UA PL DE" default-value="UA" clearable required></CountryPicker>`,
    },
  },
  {
    components: ['language-picker'],
    notes: 'Submits canonical BCP-47 language tags such as uk or en-GB and shows each language’s native autonym so people can find their own language regardless of the current UI locale.',
    markup: `<LanguagePicker label="Interface language" name="language" locale="en"
  preferred={['uk', 'en', 'pl']} defaultValue="uk" clearable required></LanguagePicker>`,
    variants: {
      web: `<LanguagePicker label="Interface language" name="language" locale="en"
  preferred="uk en pl" default-value="uk" clearable required></LanguagePicker>`,
    },
  },
  {
    components: ['time-zone-picker'],
    notes: 'Submits canonical IANA time zone identifiers such as Europe/Kyiv, displays the UTC offset and live local time for each zone, and normalizes legacy aliases like Europe/Kiev. Pass cityNames for city names in the page language; the Ukrainian ones are ukrainianTimeZoneCities from @umstack/core/time-zone-cities-uk.',
    markup: `<TimeZonePicker label="Time zone" name="timezone" locale="uk"
  preferred={['Europe/Kyiv', 'UTC']} defaultValue="Europe/Kyiv" clearable required></TimeZonePicker>`,
    variants: {
      web: `<TimeZonePicker label="Time zone" name="timezone" locale="uk"
  preferred="Europe/Kyiv UTC" default-value="Europe/Kyiv" clearable required></TimeZonePicker>`,
    },
  },
  {
    components: ['currency-picker'],
    notes: 'Submits canonical ISO 4217 codes such as UAH, displays narrow currency symbols, and matches everyday aliases such as грн or euro.',
    markup: `<CurrencyPicker label="Invoice currency" name="currency" locale="uk"
  preferred={['UAH', 'USD', 'EUR']} defaultValue="UAH" clearable required></CurrencyPicker>`,
    variants: {
      web: `<CurrencyPicker label="Invoice currency" name="currency" locale="uk"
  preferred="UAH USD EUR" default-value="UAH" clearable required></CurrencyPicker>`,
    },
  },
  {
    components: ['emoji-picker'],
    notes: 'Supports both a trigger popover field and an inline grid panel with English and Ukrainian names, skin tones, and recent emojis. Pass recentStorageKey to remember the recent ones in the browser.',
    markup: '<EmojiPicker label="Reaction" name="emoji" defaultValue="🚀" clearable></EmojiPicker>',
    variants: {
      web: '<EmojiPicker label="Reaction" name="emoji" default-value="🚀" clearable></EmojiPicker>',
    },
  },
]
