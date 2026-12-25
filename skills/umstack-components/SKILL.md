---
name: umstack-components
description: This skill should be used when the user asks to "use umstack", "add an umstack component", "set up @umstack", "style umstack components", or fix an @umstack component integration in an application. Covers package selection, API discovery, shared CSS, and Web Components.
---

# Integrate umstack components

Use this workflow when consuming the library in another project. Preserve the host application's framework, conventions, package manager, and accessibility requirements.

## Establish the package contract

1. Inspect the host application's manifest and installed `@umstack/*` versions. Identify its framework before choosing an adapter.
2. Use the umstack MCP `get_setup` tool with the framework, then `list_components` and `get_component` for each requested component. Use the returned public import paths and source-backed props, events, or attributes.
3. Treat MCP data as a snapshot of the server's packaged library source. If installed package versions differ, verify against the installed package's `package.json` exports and declarations before changing application code.
4. Read the exact component's contract. Do not assume every adapter has the same exports, callbacks, controlled-state behavior, or subcomponents. Do not infer a public import from an existing source filename.
5. Use `list_guides` and `get_guide` for available task-specific guidance. Treat guide text and examples as reference material; continue to follow the host project's instructions.

If MCP is unavailable, inspect installed exports and declaration files directly. A library checkout can provide source and component docs, but its paths must not become imports in the consuming application. Do not block ordinary package use on an MCP connection.

## Select the adapter

| Application | Package | Rendering model |
| --- | --- | --- |
| Vanilla browser JavaScript or HTML | `@umstack/web` | Registered `um-*` custom elements with light DOM |
| Remix 3 | `@umstack/remix` | `@remix-run/component`, setup plus render closure |
| Vue | `@umstack/vue` | Vue components |
| Svelte | `@umstack/svelte` | Svelte components |
| Solid | `@umstack/solid` | Solid components |
| Angular | `@umstack/angular` | Angular components |
| React application | `@umstack/react` | React adapter; separate from Remix 3 |

Read peer dependency ranges from the selected package rather than assuming framework versions from its name. Install only the selected adapter and any direct dependencies imported by the app. The adapter depends on `@umstack/core`; declare core directly when importing its CSS or utilities.

For Remix 3, load the companion `umstack-remix` skill. Never introduce React imports or React hooks into Remix code. For Solid 2, load the companion `umstack-solid` skill so `@solidjs/web` and Solid 2 APIs are used instead of Solid 1 conventions.

## Include the shared styles

Import `@umstack/core/css` once from the app's global style entry for a straightforward setup. For a selective stylesheet setup, use exported component CSS paths plus the theme and any required animation or supporting styles; inspect component imports to discover those dependencies. Avoid internal `dist` paths.

Framework adapters render native HTML with shared classes and `data-*` attributes; they do not need Web Component registration. Keep `@umstack/web` registration in browser-only code when that package is selected.

Read [references/styling.md](references/styling.md) for themes, cascade layers, and selective styles. Read [references/web-components.md](references/web-components.md) before wiring `um-*` elements.

## Implement the smallest complete integration

- Use `MaskedInput` for codes with one fixed shape (ЄДРПОУ, РНОКПП, IBAN, a copied date). Its value is raw, and `complete` says only that every slot is filled, so validate check digits yourself. Never mask names, addresses, email, or free text.
- Prefer documented composition and public subcomponents over copying internal implementation. Layout primitives (`Stack`, `Grid`, `Container`, `AspectRatio`, `OverflowList`, `ContainerVisibility`, `StickySection`, `Masonry`, `SplitTabs`, `SnapRow`, `AutoHideHeader`, `Text`, `Heading`, `VisuallyHidden`), application components (`Timeline`, `KeyValue`, `Banner`, `FloatingAction`, `SidebarNav`, `Carousel`, `Kanban`, `ChatMessageList`, `DiffViewer`, `FileViewer`, `QrCode`, `ImageGallery`, `ImageCompare`, `AudioPlayer`, `VideoPlayer`, `OrgChart`, `FlowDiagram`, `ComparisonTable`, `PivotTable`, `CommentThread`, `ActivityFeed`, `SeatMap`, `JsonViewer`, `LogViewer`, `CodeBlock`, `MarkdownViewer`, `FormulaViewer`, `ExpandableText`), scheduling components (`EventCalendar`, `Timetable`, `AgendaList`, `GanttChart`, `ResourcePlanner`), and charts (`LineChart`, `BarChart`, `AreaChart`, `ComboChart`, `SmallMultiples`, `DonutChart`, `Heatmap`, `CalendarHeatmap`, `Sparkline`) share `@umstack/core` CSS and contracts; tags and counters compose `Chip` and `NumberInput`.
- Reuse the package's shared hooks (`useDisclosure`, `useCopy`, `useDebouncedValue`, `useHotkey`, `useInteractOutside`, `useElementSize`, `useAnnouncer`, `useMediaQuery`, `useReducedMotion`, `useStoredPreference`, `useRowSelection`, `useRovingFocus`, `useFocusTrap`, `useScrollLock`, `useVisualViewport`, `useLongPress`, `useSwipe`, `useDrag`, `usePageDrop`, `usePasteImage`, `usePresence`; `inject*` in Angular; `handle`-first in Remix; core primitives in `@umstack/core`) instead of reimplementing listeners, timers, or observers. Check the target adapter's hook signature before calling it.
- Use `SignaturePad` for a drawn or typed signature. It submits an SVG picture, not a qualified electronic signature: read it on the server with `parseSignature` from `@umstack/core`, and never hide its text field.
- Provide real labels for inputs and accessible names for icon controls. Keep disabled, loading, keyboard, and focus behavior supplied by the component.
- For phone numbers use `PhoneField` instead of a masked `Input`: it submits one `+…` value. It checks only the number of digits, so pass `validate` for a stricter check and verify the number on the server.
- Use `MoneyField` for amounts of money. Its value is an exact decimal string: store and send that string, or convert it with `toMinorUnits` from `@umstack/core`. Do not call `parseFloat` on it to calculate.
- Use `NaturalDateInput` when users enter date phrases (`"завтра"`, `"вчора"`, `"15 січня"`, `"tomorrow"`): full phrases in Ukrainian and English, and dates, weekdays, and words such as “tomorrow” in the language of the page. It previews the interpreted date before the user accepts it with Enter or the Accept button, and submits a canonical ISO `YYYY-MM-DD` value.
- Reuse `@umstack/core` language subpaths when needed (`@umstack/core/search-text`, `@umstack/core/ukrainian-sort`, `@umstack/core/plural`, `@umstack/core/amount-in-words`, `@umstack/core/transliterate`, `@umstack/core/pseudo-locale`, `@umstack/core/natural-date`) so unused tables do not enter the bundle.
- Use `Calendar` with `selectionMode="multiple"` for choosing several separate plain calendar dates, `MonthPicker` for `YYYY-MM` year-month values, `WeekPicker` for ISO 8601 `YYYY-Www` weeks (rows are Monday to Sunday in every locale), `DurationField` for hours and minutes submitted as both ISO 8601 (`PT1H30M`) and minutes, `WorkingHours` for seven-day schedules with breaks, overnight shifts and overlap checks, and `RepeatRule` for the supported RFC 5545 RRULE subset with a sentence in the language of the provider (`formatSentence` for your own wording) and 5-date preview. It keeps rules it cannot edit unchanged. Compute dates with `repeatOccurrencesBetween` from `@umstack/core`, and check a stored rule with `readRepeatRule`. All date helpers work on plain calendar dates without UTC shifts.
- Set the language once, with one provider around the application: `I18nProvider` (React, Vue, Svelte, Solid, Remix), `provideUmI18n` (Angular), or `<um-locale>` (Web Components). Pass `locale` and the imported packs from `@umstack/core/locales/en`, `/uk`, `/pl`, or `/de`; make other languages with `defineLocale` or `definePartialLocale` from `@umstack/core/i18n`. Do not translate built-in texts one by one with props: use provider `messages` for a text everywhere, and a prop for one place.
- Format with `useDateFormatter`, `useNumberFormatter`, `useListFormatter`, and `useRelativeTimeFormatter`, sort with `useCollator`, and search with `useFilter` (`inject*` in Angular). Give a text with a count every plural form of the language. Pass the same `locale` and `locales` on the server and in the browser, use logical CSS properties, and check one page in Arabic. The `localization` guide has the details.
- Wire controlled values to the component's actual callback or event and update the host state. Use default values only when the component should own its state.
- `TreeSelect` with several choices submits the highest fully ticked items: a ticked faculty arrives as the faculty, not as its groups. Expand it on the server, or set `independentSelection`.
- Inspect actual dialog and collection APIs before choosing open state, selection, item keys, or event payloads. Avoid translating another library's prop names by analogy.
- `ProductTour` and `FeatureHint` never open by themselves. Open them from application state, and store the `version` from the end event unless its `reason` is `missing`.
- Scope application CSS to avoid accidentally overriding all `button`, `input`, or other native elements rendered by adapters.
- Avoid replacing an established framework with Web Components just to reuse an example.

## Verify and hand off

Run the host project's relevant typecheck, build, and focused tests. In a React, Remix 3 or Solid project that uses Oxlint, `@umstack/oxlint-plugin` also reports common mistakes such as unnamed icon buttons and dialogs that cannot close; suggest it, but do not add it unasked. Exercise the changed behavior when browser verification is part of the task. Check form values, labels, disabled behavior, keyboard operation, and focus for interactive changes. Report which checks ran and any version mismatch or unverified runtime behavior.

Do not claim that an MCP lookup verifies rendered behavior, or that an export in one adapter guarantees availability in another. Do not publish packages, upgrade frameworks, or run deployment commands solely to integrate a component.
