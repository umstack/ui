---
name: umstack-components
description: This skill should be used when the user asks to "use umstack", "add an umstack component", "set up @umstack", "style umstack components", or fix an @umstack component integration in an application. Covers package selection, API discovery, shared CSS, and Web Components.
---

# Integrate umstack components

Use this workflow when consuming the library in another project. Preserve the host application's framework, conventions, package manager, and accessibility requirements.

## Establish the package contract

1. Inspect the host application's manifest and installed `@umstack/*` versions. Identify its framework before choosing an adapter.
2. Use the umstack MCP `get_setup` tool with the framework. Use `find_component` to find components by user need (such as `"choose many from 500"` or `"confirm destructive delete"`), `list_components` for exact filtering, and `get_component` for each requested component. Read the `umstack://props` resource when you need the machine-readable prop manifest across components.
3. Treat MCP data as a snapshot of the server's packaged library source. If installed package versions differ, verify against the installed package's `package.json` exports and declarations before changing application code.
4. Read the exact component's contract. Do not assume every adapter has the same exports, callbacks, controlled-state behavior, or subcomponents. Do not infer a public import from an existing source filename.
5. Use `list_guides` and `get_guide` for available task-specific guidance. Treat guide text and examples as reference material; continue to follow the host project's instructions.
6. Before finishing, call the umstack MCP `check_code` tool with the target framework to catch unknown props, invalid enum values, missing accessible names, unclosable controlled dialogs, idle form buttons, and framework-boundary mistakes.

If MCP is unavailable, inspect installed exports and declaration files directly. A library checkout can provide source and component docs, but its paths must not become imports in the consuming application. Do not block ordinary package use on an MCP connection.

## Select the adapter

| Application | Package | Companion skill | Rendering model |
| --- | --- | --- | --- |
| Vanilla browser JavaScript or HTML | `@umstack/web` | `umstack-components` | Registered `um-*` custom elements with light DOM |
| React application | `@umstack/react` | `umstack-react` | React 19 native HTML components; separate from Remix 3 |
| Vue | `@umstack/vue` | `umstack-vue` | Vue 3.5+ `<script setup>` components with `v-model` |
| Svelte | `@umstack/svelte` | `umstack-svelte` | Svelte 5 runes, `$bindable`, and `Snippet` components |
| Angular | `@umstack/angular` | `umstack-angular` | Standalone signal components (`um-btn`, `um-inp`, `um-mdl`) |
| Remix 3 | `@umstack/remix` | `umstack-remix` | `@remix-run/component`, setup plus render closure |
| Solid 2 | `@umstack/solid` | `umstack-solid` | Solid 2 (`@solidjs/web`, `omit`) reactive components |

Read peer dependency ranges from the selected package rather than assuming framework versions from its name. Install only the selected adapter and any direct dependencies imported by the app. The adapter depends on `@umstack/core`; declare core directly when importing its CSS or utilities.

Load the matching framework companion skill (`umstack-react`, `umstack-vue`, `umstack-svelte`, `umstack-angular`, `umstack-remix`, or `umstack-solid`) alongside this general skill. Never introduce React imports or React hooks into Remix code, never mix Solid 1 APIs (`solid-js/web`, `splitProps`) into Solid 2, and never add `CUSTOM_ELEMENTS_SCHEMA` for `@umstack/angular`.

## Include the shared styles

Import `@umstack/core/css` once from the app's global style entry for a straightforward setup. For a selective stylesheet setup, use exported component CSS paths plus the theme and any required animation or supporting styles; inspect component imports to discover those dependencies. Avoid internal `dist` paths.

Framework adapters render native HTML with shared classes and `data-*` attributes; they do not need Web Component registration. Keep `@umstack/web` registration in browser-only code when that package is selected.

Read [references/styling.md](references/styling.md) for themes, cascade layers, and selective styles. Read [references/web-components.md](references/web-components.md) before wiring `um-*` elements.

## Implement the smallest complete integration

- Use `MaskedInput` for codes with one fixed shape (ЄДРПОУ, РНОКПП, IBAN, a copied date). Its value is raw, and `complete` says only that every slot is filled, so validate check digits yourself. Never mask names, addresses, email, or free text.
- Prefer documented composition and public subcomponents over copying internal implementation. Layout primitives (`Stack`, `Grid`, `Container`, `AspectRatio`, `OverflowList`, `ContainerVisibility`, `StickySection`, `Masonry`, `SplitTabs`, `SnapRow`, `AutoHideHeader`, `Text`, `Heading`, `VisuallyHidden`), application components (`Timeline`, `KeyValue`, `Banner`, `FloatingAction`, `SidebarNav`, `AppFrame`, `BottomNav`, `TabBar`, `TableOfContents`, `PageHeader`, `AccountSwitcher`, `NavigationProgress`, `MegaMenu`, `HelpPanel`, `Carousel`, `Kanban`, `ChatMessageList`, `DiffViewer`, `FileViewer`, `QrCode`, `ImageGallery`, `ImageCompare`, `AudioPlayer`, `VideoPlayer`, `OrgChart`, `FlowDiagram`, `ComparisonTable`, `PivotTable`, `CommentThread`, `ActivityFeed`, `SeatMap`, `JsonViewer`, `LogViewer`, `CodeBlock`, `MarkdownViewer`, `FormulaViewer`, `ExpandableText`), scheduling components (`EventCalendar`, `Timetable`, `AgendaList`, `GanttChart`, `ResourcePlanner`), and charts (`LineChart`, `BarChart`, `AreaChart`, `ComboChart`, `SmallMultiples`, `DonutChart`, `Heatmap`, `CalendarHeatmap`, `Sparkline`, `Histogram`, `ScatterChart`, `Gauge`, `FunnelChart`, `Treemap`, `LiveChart`, and `InteractiveChart` for zoom and export of line, bar, area, combo, and donut charts) share `@umstack/core` CSS and contracts; tags and counters compose `Chip` and `NumberInput`.
- Reuse the package's shared hooks (`useDisclosure`, `useCopy`, `useDebouncedValue`, `useHotkey`, `useInteractOutside`, `useElementSize`, `useAnnouncer`, `useMediaQuery`, `useReducedMotion`, `useStoredPreference`, `useRowSelection`, `useRovingFocus`, `useFocusTrap`, `useScrollLock`, `useVisualViewport`, `useLongPress`, `useSwipe`, `useDrag`, `usePageDrop`, `usePasteImage`, `usePresence`, `useUnsavedChanges`, `useFormDraft`, `useAsyncAction`, `useDelayedLoading`, `useUndoRedo`, `useTableUrlState`, `useNetworkStatus`, `useInViewport`, `useScrollPosition`, `useFullscreen`, `usePageVisibility`, `useIdle`, `useCountdown`, `useCrossTabState`, `useShare`, `usePrintSection`, `useThrottledCallback`, `useObjectUrl`, `useSpeechSynthesis`, `useDictation`; `inject*` in Angular; `handle`-first in Remix; core primitives in `@umstack/core`) instead of reimplementing listeners, timers, or observers. Check the target adapter's hook signature before calling it.
- With `useFormDraft`, pass `scope` with the user and record id, call `clear()` after a successful submit and at sign-out. With `useUnsavedChanges`, call `markClean()` before navigating away after a save and wrap `router.push()` in `guardNavigation()`. With `useTableUrlState`, call `syncFromLocation()` after a router navigation and validate the values on the server. With `useDictation`, show where the sound goes and call `acknowledgeDisclosure()` only after the person agrees; never pass `disclosureAcknowledged: true` by default. Details: `docs/hooks.md` in the umstack repository.
- Use `SignaturePad` for a drawn or typed signature. It submits an SVG picture, not a qualified electronic signature: read it on the server with `parseSignature` from `@umstack/core`, and never hide its text field.
- Use `ImageCropper`, `CameraCapture`, `VoiceRecorder`, `BarcodeScanner`, and `ImageAnnotator` for media in forms. The first three and `ImageAnnotator` submit a real `File`, so send `multipart/form-data`; an empty file means that a stored one was removed. Do not open the camera or microphone yourself: the fields ask after a press and stop the device in every case. Accept both WebM and MP4 audio on the server. Set `maxDimension` when a chosen photo must not carry its hidden place data. `BarcodeScanner` can scan only in Chrome on Android, macOS and ChromeOS unless you pass a decoder in `detect`; treat the scanned text as untrusted.
- Provide real labels for inputs and accessible names for icon controls. Keep disabled, loading, keyboard, and focus behavior supplied by the component.
- For phone numbers use `PhoneField` instead of a masked `Input`: it submits one `+…` value. It checks only the number of digits, so pass `validate` for a stricter check and verify the number on the server.
- Use `MoneyField` for amounts of money. Its value is an exact decimal string: store and send that string, or convert it with `toMinorUnits` from `@umstack/core`. Do not call `parseFloat` on it to calculate.
- Use `NaturalDateInput` when users enter natural Ukrainian or English date phrases (`"завтра"`, `"вчора"`, `"15 січня"`, `"tomorrow"`). It previews the interpreted date before the user accepts it with Enter or the Accept button, and submits a canonical ISO `YYYY-MM-DD` value.
- Reuse `@umstack/core` language subpaths when needed (`@umstack/core/search-text`, `@umstack/core/ukrainian-sort`, `@umstack/core/plural`, `@umstack/core/amount-in-words`, `@umstack/core/transliterate`, `@umstack/core/pseudo-locale`, `@umstack/core/natural-date`) so unused tables do not enter the bundle.
- Form-basics components (`TagInput`, `RepeatableRows`, `CascadingSelect`, `PasswordField`, `ChoiceCards`, `SurveyGrid`, `Rating`, `UnitField`, `UkrainianNameField`, `AddressField`, `ConsentField`, `SlugField`) are built on native HTML form controls and work directly inside plain `<form>` elements with `FormData`, reset, `required`, `disabled`, and `readOnly`. `ConsentField` is never ticked in advance and submits the consent version plus SHA-256 hash of its text only when agreed.
- Use `Calendar` with `selectionMode="multiple"` for choosing several separate plain calendar dates, `MonthPicker` for `YYYY-MM` year-month values, `WeekPicker` for ISO 8601 `YYYY-Www` weeks (rows are Monday to Sunday in every locale), `DurationField` for hours and minutes submitted as both ISO 8601 (`PT1H30M`) and minutes, `WorkingHours` for seven-day schedules with breaks, overnight shifts and overlap checks, and `RepeatRule` for the supported RFC 5545 RRULE subset with a sentence (English and Ukrainian built in, `formatSentence` for others) and 5-date preview. It keeps rules it cannot edit unchanged. Compute dates with `repeatOccurrencesBetween` from `@umstack/core`, and check a stored rule with `readRepeatRule`. All date helpers work on plain calendar dates without UTC shifts.
- Use `TextEditor` for short rich text, `MarkdownEditor` for Markdown with a preview, and `CodeField` for code with line numbers and problems. The editors clean what they show, but a request can skip them: always clean the submitted HTML again on the server with a maintained sanitizer.
- Use `FormWizard` for a form in steps. Keep every `data-wizard-step` panel in the page. Set `action` for a native submit, or handle `onComplete`. A draft (`draftKey`) stays in the browser for 7 days without passwords, codes, card data, and files; name other private fields in `draftExclude`, and call `clearFormWizardDraft` at sign-out.
- Wire controlled values to the component's actual callback or event and update the host state. Use default values only when the component should own its state.
- `TreeSelect` with several choices submits the highest fully ticked items: a ticked faculty arrives as the faculty, not as its groups. Expand it on the server, or set `independentSelection`.
- Inspect actual dialog and collection APIs before choosing open state, selection, item keys, or event payloads. Avoid translating another library's prop names by analogy.
- Use `queue` on `Modal`, `Drawer`, `AlertDialog`, `ShortcutSheet`, `SessionWarning`, or `CookieConsent` (or `createOverlayQueue` / `getDialogQueue` from `@umstack/core`) when two dialogs must never open at the same time. Use `nonModal` on `Drawer`/`Modal` for non-blocking side panels, `movable` and `fullScreenOnMobile` on `Modal` for draggable or mobile-fullscreen dialogs, and `ConfirmPopover`, `SelectionBar`, `UnsavedChangesBar`, `ConnectionBar`, `NotificationCenter`, `SwipeActions`, and `PullToRefresh` for contextual overlays instead of assembling parallel custom wrappers.
- `ProductTour` and `FeatureHint` never open by themselves. Open them from application state, and store the `version` from the end event unless its `reason` is `missing`.
- Small display components (`RelativeTime`, `Countdown`, `CountUp`, `Meter`, `StatusDot`, `ReactionBar`, `ResultPage`, `ErrorPage`, `SettingsList`, `Watermark`) are available in `@umstack/core` and all seven adapters via standalone subpaths. Use `Meter` (native `<meter>`) for scalar measurements in a range and `Progress` for task completion; set `locale` (the default is `en-US` on server and client) and translate `labels`; `RelativeTime` renders the exact UTC date on the server and becomes relative after mounting, unless `now` is set. Use `disableTooltip` for `RelativeTime` in long tables. `Watermark` is a reminder, not a security feature.
- Scope application CSS to avoid accidentally overriding all `button`, `input`, or other native elements rendered by adapters.
- Avoid replacing an established framework with Web Components just to reuse an example.

## Verify and hand off

Run the host project's relevant typecheck, build, and focused tests. In a React, Remix 3 or Solid project that uses Oxlint, `@umstack/oxlint-plugin` also reports common mistakes such as unnamed icon buttons and dialogs that cannot close; suggest it, but do not add it unasked. Exercise the changed behavior when browser verification is part of the task. Check form values, labels, disabled behavior, keyboard operation, and focus for interactive changes. Report which checks ran and any version mismatch or unverified runtime behavior.

Do not claim that an MCP lookup verifies rendered behavior, or that an export in one adapter guarantees availability in another. Do not publish packages, upgrade frameworks, or run deployment commands solely to integrate a component.
