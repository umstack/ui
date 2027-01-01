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
    notes: 'Use the length specified by the verification flow. Cell 0 accepts the full code length so one-time-code autofill distributes across cells while remaining cells keep maxlength 1. Preserve paste, per-digit labels, and completion callbacks/events (onComplete in Remix/React/Svelte, @complete in Vue, um-complete in Web). Set name to submit the whole code as one form value; reset restores the starting code. There is no required attribute, so check the length on the server.',
    markup: '<InputOTP length={6} name="code"></InputOTP>',
  },
  {
    components: ['calendar'],
    notes: 'Name the calendar for its purpose. ISO dates identify values, while the locale controls the displayed month, weekdays, and numbers. Use DateInput or DatePicker when the form needs to submit a value.',
    markup: '<Calendar label="Travel dates" defaultValue="2026-09-15" locale="en-US"></Calendar>',
  },
  {
    components: ['color-picker'],
    notes: 'Give the field a visible label and a form name. The form submits canonical hex, whatever notation the user types. Label the swatches so their names are announced. Built-in texts follow the localization provider; labels replace single texts.',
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
    components: ['image-cropper'],
    notes: 'Give the field a visible label and a form name. The form receives the cropped picture as a file, drawn at its real pixels, without the hidden data of the original. Set aspectRatio for a fixed shape and maxDimension to limit the size. A picture from another site needs CORS headers there, or the field says that it cannot be changed. Use cropImageToFile to upload without a form. See the [media fields contract](../media-fields.md) for stored pictures and limits.',
    markup: '<ImageCropper label="Profile photo" name="avatar" aspectRatio={1} maxDimension={1024} required></ImageCropper>',
    variants: {
      web: '<ImageCropper label="Profile photo" name="avatar" aspect-ratio="1" max-dimension="1024" required></ImageCropper>',
    },
  },
  {
    components: ['camera-capture'],
    notes: 'The camera is asked for only after a press and stops after the photo, on close, reset, disable, a hidden page and unmount. Upload always works. The form receives a file. A chosen photo is sent unchanged, with hidden data such as the place where it was taken; set maxDimension to redraw it smaller and without that data. See the [media fields contract](../media-fields.md).',
    markup: '<CameraCapture label="Student ID photo" name="photo" maxDimension={2000} required></CameraCapture>',
    variants: {
      web: '<CameraCapture label="Student ID photo" name="photo" max-dimension="2000" required></CameraCapture>',
    },
  },
  {
    components: ['voice-recorder'],
    notes: 'The microphone is asked for only after a press and stops with the recording, on reset, disable, leaving the page and unmount. The form receives a file. Its type depends on the browser: usually WebM in Chrome and Firefox and MP4 in Safari, so the server must accept both. Set maxDuration in seconds; there is no limit without it. See the [media fields contract](../media-fields.md).',
    markup: '<VoiceRecorder label="Voice note" name="voice" maxDuration={120} required></VoiceRecorder>',
    variants: {
      web: '<VoiceRecorder label="Voice note" name="voice" max-duration="120" required></VoiceRecorder>',
    },
  },
  {
    components: ['barcode-scanner'],
    notes: 'Typing and pasting always work. Scanning does not: Safari, Firefox, and Chrome on Windows and Linux have no decoder, and there the field shows no scan buttons and says so. Pass your own decoder in detect to scan everywhere, on the Web element as the detect property; see the [media fields contract](../media-fields.md) for the read-codes module of this example and the browser table. A scanned value is untrusted text. The field never opens it, and your application must check it before use.',
    markup: '<BarcodeScanner label="Parcel barcode" name="code" detect={readCodes} required></BarcodeScanner>',
    variants: {
      web: '<BarcodeScanner label="Parcel barcode" name="code" required></BarcodeScanner>',
    },
    variantSetup: {
      ...Object.fromEntries(['remix', 'react', 'vue', 'svelte', 'solid'].map(id => [id, { imports: ["import { readCodes } from './read-codes'"] }])),
      angular: { imports: ["import { readCodes } from './read-codes'"], body: 'readonly readCodes = readCodes' },
    },
    // The decoder is the application's own module, which the parity suites do not have.
    parity: {
      markup: '<BarcodeScanner label="Parcel barcode" name="code" required></BarcodeScanner>',
      variants: {},
      variantSetup: {},
    },
  },
  {
    components: ['image-annotator'],
    notes: 'Give the field a visible label and a form name. The form receives the picture together with its marks as one file, or nothing while there are no marks. Everything works from the keyboard: add a shape or a note, then move it with the arrow keys and resize it with Shift. Keep the value from onValueChange when marks must stay editable later. A picture from another site needs CORS headers there. See the [media fields contract](../media-fields.md).',
    markup: '<ImageAnnotator label="Inspection photo" name="markup" src="/photos/parcel.jpg" required></ImageAnnotator>',
  },
  {
    components: ['transfer-list'],
    notes: 'Give the field a visible label, and give every item a unique value. The form submits one field for each chosen value, in order. Use MultiAutocomplete for a few choices and TransferList when people compare two long lists or set an order. Built-in texts follow the localization provider; labels replace single texts. See the [transfer list contract](../transfer-list.md).',
    markup: `<TransferList label="Course students" name="students" defaultValue={['anna']} reorderable required
  items={${studentItems}}></TransferList>`,
    variants: {
      web: `<TransferList label="Course students" name="students" defaultValue='["anna"]' reorderable required
  items='${studentJson}'></TransferList>`,
    },
  },
  {
    components: ['range-slider'],
    notes: 'Use it for a rough lower and upper value on one scale. For exact values use two NumberInput fields. The handles are native range inputs, so the arrow keys work, and one handle never passes the other. startName and endName send both values with the form. Load results from onValueCommit, because onValueChange runs for every pixel of a drag. formatOptions decides how values are shown and spoken. See the [range slider contract](../range-slider.md).',
    markup: `<RangeSlider label="Price" startName="priceFrom" endName="priceTo" max={5000} step={100} defaultValue={[1000, 3000]} showValue></RangeSlider>`,
    variants: {
      web: `<RangeSlider label="Price" start-name="priceFrom" end-name="priceTo" max="5000" step="100" default-value="[1000,3000]" show-value></RangeSlider>`,
    },
  },
  {
    components: ['editable-text'],
    notes: 'Use it for one short text that people mostly read and sometimes change, such as a title. For a form use Input. A press, Enter, or Space opens the input. Enter and leaving the field save, Escape drops the change, and an unchanged text is not saved. Return the promise of your request from onSave: the input stays open and busy, and a rejected promise or { error } keeps what was typed. Angular names this input saveAction, and in Web Components onSave is a property. onValueChange runs after a successful save. See the [editable text contract](../editable-text.md).',
    markup: `<EditableText label="Course name" name="course" defaultValue="Linear Algebra" required></EditableText>`,
    variants: {
      web: `<EditableText label="Course name" name="course" default-value="Linear Algebra" required></EditableText>`,
    },
  },
  {
    components: ['rich-select'],
    notes: 'Use it when a picture, a second line, or groups help to tell options apart, or when several options can be chosen. For a short plain list use Select, which opens the system list. The picture is decoration, so the label has to say the same. With selectionMode="multiple" the form gets one entry per value. A stored value that is not in options stays and is submitted. errorMessage also stops the form. Search covers names, second lines, and keywords. There is no slot for custom content: options are data. Built-in texts follow the localization provider; labels replace single texts. See the [rich select contract](../rich-select.md).',
    markup: `<RichSelect label="Course teacher" name="teacher" searchable required
  options={[{ value: 'olena', label: 'Olena Kovalenko', description: 'Professor', group: 'Computer Science' }]}></RichSelect>`,
    variants: {
      web: `<RichSelect label="Course teacher" name="teacher" searchable required
  options='[{"value":"olena","label":"Olena Kovalenko","description":"Professor","group":"Computer Science"}]'></RichSelect>`,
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
    notes: 'Give the field a visible label and a form name. The form submits one international number such as +380671234567, whatever the user types or pastes. Set `defaultCountry` when most users share a country. Built-in texts and country names follow the localization provider; labels replace single texts. The built-in check covers only the number of digits, so verify the number on the server.',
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
    notes: 'Use ISO strings for dates and bounds. Give the field a persistent label and preserve the calendar’s keyboard dismissal and focus behavior. An empty `required` field stops the form, takes the focus and shows a message; `errorMessage` replaces that text. Check the adapter before using Web and Remix segmented-field features in another framework.',
    markup: '<DatePicker label="Booking date" name="booking" min="2026-09-10" max="2026-10-20" required></DatePicker>',
  },
  {
    components: ['month-picker'],
    notes: 'The value and submitted form field are a plain ISO year-month string (YYYY-MM). Set min, max, and unavailableMonths with plain year-month or ISO date strings. Built-in texts follow the localization provider; labels replace single texts.',
    markup: '<MonthPicker label="Billing month" name="month" locale="uk-UA" defaultValue="2026-09" min="2026-01" max="2027-12" clearable required></MonthPicker>',
  },
  {
    components: ['week-picker'],
    notes: 'The value and submitted form field are an ISO 8601 week string (YYYY-Www), and each row of the grid is one such week, Monday to Sunday, in every locale. With another firstDayOfWeek a row shows days of two ISO weeks, and a click picks the week of the clicked day. Bounds and unavailableWeeks accept ISO week strings.',
    markup: '<WeekPicker label="Sprint week" name="week" locale="uk-UA" defaultValue="2026-W53" clearable required></WeekPicker>',
  },
  {
    components: ['duration-field'],
    notes: 'Submits canonical ISO 8601 duration (PT1H30M) under name and whole minutes (90) under minutesName. Bounds accept ISO 8601 strings or numbers of minutes. The step applies to the arrows and buttons, not to typed values. A stored value that is not a whole number of minutes is shown as an error, not rounded.',
    markup: '<DurationField label="Lesson duration" name="duration" minutesName="minutes" defaultValue="PT1H30M" min="PT15M" max="PT8H" step={15} clearable required></DurationField>',
  },
  {
    components: ['working-hours'],
    notes: 'Manages a seven-day schedule with breaks, closed days, copy-to-other-days, overnight shifts past midnight, and automatic same-day and cross-midnight overlap validation. A break is the gap between two shifts of a day. A day missing from a stored schedule is closed. Submits canonical JSON under name; validate it on the server with parseWorkingHoursJson and validateWorkingHours from @umstack/core.',
    markup: '<WorkingHours label="Clinic hours" name="hours" locale="uk-UA" required></WorkingHours>',
  },
  {
    components: ['repeat-rule'],
    notes: 'Produces an RFC 5545 RRULE string for the supported subset (FREQ, INTERVAL, BYDAY, BYMONTHDAY, BYMONTH, UNTIL, COUNT, WKST), shows it as a sentence, and previews the next five plain calendar dates from startDate. The value is empty when nothing repeats. A rule outside the subset is kept and submitted unchanged until the user picks a frequency. The sentence is built in for English and Ukrainian; pass labels and formatSentence for other languages. To list dates in the application, use repeatOccurrencesBetween from @umstack/core.',
    markup: '<RepeatRule label="Lecture recurrence" name="rrule" locale="uk-UA" startDate="2026-01-05" defaultValue="FREQ=WEEKLY;INTERVAL=2;BYDAY=MO;UNTIL=20260630" required></RepeatRule>',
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
    components: ['tag-input'],
    notes: 'Set type="email" or supply a validate function for domain checks. Pasted lists split on commas, semicolons, tabs, and newlines; duplicates and invalid entries are refused with a clear message. Read submitted entries with FormData.getAll.',
    markup: `<TagInput label="Invite emails" name="emails" type="email" defaultValue={['anna@edu.ua']} required></TagInput>`,
    variants: {
      web: `<TagInput label="Invite emails" name="emails" type="email" defaultValue='["anna@edu.ua"]' required></TagInput>`,
    },
  },
  {
    components: ['repeatable-rows'],
    notes: 'Define row fields once and set minRows and maxRows for group bounds. Row actions manage focus and announce changes, while field names stay indexed in visual order (e.g. team[0].name). For your own controls, use renderRow in React, Remix, Solid, and Web, the row slot in Vue, the renderRow snippet in Svelte, or <ng-template #row let-row> in Angular, and spread repeatableControl(row, name) from @umstack/core on each input, select, or textarea. Copying, moving, and reset then keep its value.',
    markup: `<RepeatableRows label="Team members" name="team" minRows={1} maxRows={4}
  fields={[{ name: 'name', label: 'Name', required: true }]}></RepeatableRows>`,
    variants: {
      web: `<RepeatableRows label="Team members" name="team" minRows={1} maxRows={4}
  fields='[{"name":"name","label":"Name","required":true}]'></RepeatableRows>`,
    },
  },
  {
    components: ['cascading-select'],
    notes: 'Provide ordered levels (such as faculty, department, group) with static children or async loadOptions. Earlier requests are aborted and late answers are ignored whenever an upper level changes. A saved child that the parent no longer offers is cleared with a message instead of being submitted.',
    markup: `<CascadingSelect label="Academic unit"
  levels={[{ id: 'faculty', label: 'Faculty', options: [{ value: 'science', label: 'Science' }] }, { id: 'department', label: 'Department' }]} required></CascadingSelect>`,
    variants: {
      web: `<CascadingSelect label="Academic unit"
  levels='[{"id":"faculty","label":"Faculty","options":[{"value":"science","label":"Science"}]},{"id":"department","label":"Department"}]' required></CascadingSelect>`,
    },
  },
  {
    components: ['password-field'],
    notes: 'Set purpose to "current-password" or "new-password" so password managers work correctly. Pasting is never blocked. List only verifiable rules and avoid unprovable strength labels. Length counts Unicode characters after NFC, so ї and a simple emoji count once. In Web Components, set the value property, never an attribute; um-value-change carries no password, so read value from the element.',
    markup: '<PasswordField label="New password" name="password" purpose="new-password" minLength={12} required></PasswordField>',
    variants: {
      web: '<PasswordField label="New password" name="password" purpose="new-password" minlength="12" required></PasswordField>',
    },
  },
  {
    components: ['choice-cards'],
    notes: 'Built on native radio buttons (single mode) or checkboxes (multiple mode). Keep decorative card images with empty alt text so titles are not repeated by screen readers.',
    markup: `<ChoiceCards label="Course format" name="format"
  options={[{ value: 'online', title: 'Online' }, { value: 'campus', title: 'On campus' }]} required></ChoiceCards>`,
    variants: {
      web: `<ChoiceCards label="Course format" name="format"
  options='[{"value":"online","title":"Online"},{"value":"campus","title":"On campus"}]' required></ChoiceCards>`,
    },
  },
  {
    components: ['survey-grid'],
    notes: 'Applies one shared scale across many questions using native radio groups per row. Stacks into cards with visible scale labels on small screens.',
    markup: `<SurveyGrid label="Course feedback" name="survey"
  questions={[{ id: 'clarity', label: 'Goals were clear' }]}
  scale={[{ value: '1', label: 'Disagree' }, { value: '2', label: 'Agree' }]} required></SurveyGrid>`,
    variants: {
      web: `<SurveyGrid label="Course feedback" name="survey"
  questions='[{"id":"clarity","label":"Goals were clear"}]'
  scale='[{"value":"1","label":"Disagree"},{"value":"2","label":"Agree"}]' required></SurveyGrid>`,
    },
  },
  {
    components: ['rating'],
    notes: 'Built on native radio buttons with star and number variants. Supports native arrow-key navigation, required validation, and an optional clear button.',
    markup: '<Rating label="Course rating" name="score" max={5} allowClear required></Rating>',
  },
  {
    components: ['unit-field'],
    notes: 'Use a fixed unitSymbol/unitLabel or a selectable units list (kg, m², litres). The spoken unit name is linked via aria-describedby so screen readers read it with the value. The number is submitted as an exact decimal string with a dot. Changing the unit keeps the number and does not convert it. Set locale when the page language differs from the browser language: it decides whether 1,234 is a decimal or a grouped number.',
    markup: '<UnitField label="Room area" name="area" unitName="areaUnit" unit="m2" unitSymbol="m²" unitLabel="square metres" required></UnitField>',
  },
  {
    components: ['ukrainian-name-field'],
    notes: 'Uses standard family-name, given-name, and additional-name autocomplete tokens. The patronymic is always optional, because some people have none. Pasting a full name into an empty group splits it, says so, and offers undo; other fields that already have text are never overwritten.',
    markup: '<UkrainianNameField label="Student full name" name="student" required></UkrainianNameField>',
  },
  {
    components: ['address-field'],
    notes: 'Uses address-level1, address-level2, address-line1, address-line2, and postal-code autocomplete tokens. It needs no map service. The postcode must have five digits unless you pass postcodePattern for other countries; the pattern is matched against the whole postcode of up to 12 characters.',
    markup: '<AddressField label="Postal address" name="address" required></AddressField>',
  },
  {
    components: ['consent-field'],
    notes: 'Never ticked in advance. Submits the consent version and SHA-256 hash of the displayed text only when agreed, and automatically unticks if the text or version changes. The hash covers the text prop exactly, encoded as UTF-8; store the text on the server under its version, and compare the hash there, because a browser can send any value.',
    markup: '<ConsentField name="consent" version="2026-09-v1" text="I agree to the data processing policy."></ConsentField>',
  },
  {
    components: ['slug-field'],
    notes: 'Derives a clean Latin slug from source (including Ukrainian transliteration) until the user edits the slug manually, with a button to follow the title again. A saved address passed as value or defaultValue never changes by itself.',
    markup: '<SlugField label="Course address" name="slug" prefix="https://courses.edu.ua/" source="Вступ до алгебри" required></SlugField>',
  },
  {
    components: ['text-editor'],
    notes: 'Give the editor a visible label and form name. It cleans its start value and everything that is pasted, but a request can skip the editor: always clean the submitted HTML again on your server with a maintained sanitizer before storing or showing it. Shortcuts follow the letter of the layout, and the physical key on layouts without Latin letters, such as Ukrainian. See the [editors contract](../editors.md).',
    markup: '<TextEditor label="Course announcement" name="announcement" placeholder="Write an update" required></TextEditor>',
  },
  {
    components: ['markdown-editor'],
    notes: 'Provide a visible label and form name so the native textarea submits raw Markdown. The preview escapes raw HTML and refuses unsafe links, but the submitted text is what the person typed: turn off raw HTML in the renderer that shows it elsewhere. See the [editors contract](../editors.md).',
    markup: '<MarkdownEditor label="Course syllabus" name="syllabus" defaultMode="split" required></MarkdownEditor>',
    variants: {
      web: '<MarkdownEditor label="Course syllabus" name="syllabus" default-mode="split" required></MarkdownEditor>',
    },
  },
  {
    components: ['code-field'],
    notes: 'Pass line and column diagnostics to mark lines and list the problems. A click or F8 goes to a problem. Tab leaves the field by default; with indentWithTab it indents, and Escape then Tab leaves. See the [editors contract](../editors.md).',
    markup: '<CodeField label="Course JSON" name="config" language="json" rows={6} required></CodeField>',
  },
  {
    components: ['form-wizard'],
    notes: 'Match each step ID in steps to a child panel carrying data-wizard-step="<id>", and keep all panels in the page. Set action for a native submit with the fields of all steps, or handle the complete event. draftKey keeps a draft in this browser for 7 days without passwords, codes, card data, and files. Name other private fields in draftExclude, put the user ID in the key on shared computers, and check all values again on the server. See the [form wizard contract](../form-wizard.md).',
    markup: `<FormWizard label="Registration" steps={[{ id: 'account', title: 'Account' }, { id: 'details', title: 'Details' }]} draftKey="reg">
  <div data-wizard-step="account"><label>Full name <input name="fullName" required /></label></div>
  <div data-wizard-step="details"><label>City <input name="city" required /></label></div>
</FormWizard>`,
    variants: {
      web: `<FormWizard label="Registration" draft-key="reg"
  steps='[{"id":"account","title":"Account"},{"id":"details","title":"Details"}]'>
  <div data-wizard-step="account"><label>Full name <input name="fullName" required /></label></div>
  <div data-wizard-step="details"><label>City <input name="city" required /></label></div>
</FormWizard>`,
    },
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
