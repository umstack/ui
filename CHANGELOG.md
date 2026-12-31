# Changelog

All public `@umstack/*` packages share one version, so they share this file. Each release adds a
section from the notes in [.changeset/](.changeset/README.md). Add a note there, not an entry here.

## 0.2.0

### Features and changes

- **angular, core, icons, react, remix, solid, svelte, vue, web:** Add theming tools. The default look does not change.

  - `data-density="compact"` or `"comfortable"` on any element changes the spacing and control sizes of the components inside it.
  - `data-text-size` (`sm` to `xl`) scales text. `createTextSizePreference()` remembers the user's choice, and `renderTextSizeInitScript()` applies it before the first paint.
  - `generateThemeFromBrand()` makes a light and a dark theme from one brand color and checks their contrast.
  - `validateRuntimeTheme()`, `applyRuntimeTheme()` and `renderRuntimeThemeStyle()` check and apply a different theme for each customer while the app runs.
  - `data-chart-palette="colorblind"` switches charts to colors that stay apart with color blindness.
  - `--um-motion-*` names the speeds and curves of all animations.
  - `EmptyState` can show eight pictures in the theme colors.
  - `renderEmailHtml()` and `createEmailStyles()` make emails from the same design values.
  - `previewFigmaTokenImport()` checks values that come back from Figma.
  - The new package `@umstack/icons` has 34 icons with entries for all seven frameworks.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add MentionField, FilterBuilder (with the shared filter model), CountryPicker, LanguagePicker, TimeZonePicker, CurrencyPicker, and EmojiPicker across core and all seven adapters, including CSS subpaths, Ukrainian-aware search, native form participation, and component guides. `@umstack/core/time-zone-cities-uk` has Ukrainian city names for TimeZonePicker.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add MoneyField: an amount with a fixed or selectable currency, formatted for the reader's language and kept as an exact decimal string. Core also exports `formatMoney`, `parseMoney`, `toMinorUnits`, and `fromMinorUnits`.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add TransferList: two lists for choosing many items, with search, select all shown, moving by button or keyboard, and optional ordering.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add TreeSelect: a form field that opens a tree to choose one or several items, with search and branches that load on demand. Ticking a parent includes everything inside it.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add `DiffViewer`, which compares two texts side by side or in one column. It marks changed words, folds unchanged lines, moves between changes, and handles up to 1,000,000 characters per text without blocking the page. `@umstack/core` also exports `compareTexts`, `compareTextsInSteps`, and `compareWords`.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add `FileViewer` (`um-file-viewer`, `UmFileViewer` in Angular). It shows a PDF, an image, or plain text from a URL or a `File`, with zoom, rotation, download, retry, and moving between files. Markup is always shown as text, and `renderers` can plug in a PDF engine or another format.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add `Kanban`, a board whose cards move by mouse, touch, keyboard, or a "Move to…" menu, with column limits and spoken updates. The board reports each move, and your data decides whether it happens; `moveKanbanCard` applies it.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add `MaskedInput` for codes, tax numbers, IBAN, and dates, with ready masks for ЄДРПОУ, РНОКПП, Ukrainian IBAN, and dates. `InputMask`, `InputMaskController`, and `maskValue` in `@umstack/core` mask any native text input.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add `Menubar` (`menubar`) to all adapters: a row of menus for the commands of an editor or another tool, with submenus, check marks, and shortcuts.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add `MonthPicker`, `WeekPicker`, `DurationField`, `WorkingHours`, and `RepeatRule` components plus multi-date selection (`selectionMode="multiple"`) on `Calendar`, backed by plain-calendar-date helpers in `@umstack/core` across all seven adapters.

  `Calendar` with several dates shows and announces how many are selected and when `maxSelected` is reached. `RepeatRule` keeps rules it cannot edit unchanged. `@umstack/core` adds `repeatOccurrences` and `repeatOccurrencesBetween` to list the dates of a repeat rule, and `readRepeatRule` to check one.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add `PhoneField`: a searchable country list, formatting while typing, and one international value
  such as `+380671234567`. It checks the number of digits; pass `validate` for a stricter check.
  `@umstack/core` also exports `parsePhoneNumber` and `formatPhoneNumber`.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add `ProductTour`, a guided tour with steps attached to page elements, and `FeatureHint`, a single hint. The page stays usable, missing elements are skipped, and your application decides when to start and what counts as already seen.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add `SignaturePad`: a form field to draw a signature or type a name, with undo, clear, SVG values, and PNG output through `signatureToPng`. The result is a picture, not a qualified electronic signature.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add `Sparkline` for table cells and stat cards, and `Heatmap` and `CalendarHeatmap` with a legend, a data table, and arrow keys to read cells. Missing values look different from zero.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add `TextEditor`, `MarkdownEditor`, `CodeField`, and `FormWizard` across `@umstack/core` and all seven adapters, each with its own subpath export and CSS file.

  The editors clean what they show. Clean submitted HTML again on your server. Drafts of `FormWizard` expire after 7 days and never hold passwords, codes, card data, or files.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add five media form fields to all seven adapters: `ImageCropper`, `CameraCapture`, `VoiceRecorder`, `BarcodeScanner` and `ImageAnnotator`. Pictures and recordings are submitted as real files, the camera and microphone are asked for only after a press, and every field works without a device. `BarcodeScanner` scans on its own only in Chrome on Android, macOS and ChromeOS; pass your own decoder in `detect` for other browsers. Core also exports the shared device helpers, such as `requestMediaStream` and `MediaDeviceSession`.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add five media viewer components across `@umstack/core` and all seven adapters: `QrCode` (ISO/IEC 18004 SVG QR encoder with L/M/Q/H error correction and SVG download), `ImageGallery` (lazy thumbnail grid with native modal `<dialog>` full-screen viewer, zoom, swipe, and RTL keyboard navigation), `ImageCompare` (before-and-after comparison slider on native range input with pointer drag and form reset), `AudioPlayer` (native audio with playback speed and chapter time marks), and `VideoPlayer` (native video with WebVTT caption tracks, language switcher, transcript, speed, full screen, and picture in picture). The framework adapters render the first content on the server.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add four components to all adapters:

  - `ContextMenu` (`context-menu`): a menu for a right click, a long press, or Shift+F10, with submenus and check marks.
  - `HoverCard` (`hover-card`): a preview card that opens when the pointer or the keyboard focus rests on a link.
  - `RangeSlider` (`range-slider`): a slider with two handles for a lower and an upper value.
  - `Splitter` (`splitter`): two panels with a border that people drag or move with the keyboard.

  The long press helper has a new option, `touchOnly`, which ignores a held mouse button.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add layout and typography components across core and all seven framework adapters: `OverflowList`, `ContainerVisibility`, `StickySection`, `Masonry`, `SplitTabs`, `SnapRow`, `AutoHideHeader`, `Text`, `Heading`, and `VisuallyHidden`, along with shared container-visibility and overflow-count helpers in `@umstack/core`.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add pure language helpers in `@umstack/core` (bidirectional wrong-keyboard-layout and apostrophe-insensitive search integrated into `Autocomplete`, `MultiAutocomplete`, `CommandPalette`, `TreeSelect`, `TransferList`, and `PhoneField`; Ukrainian alphabetical sorting; `Intl.PluralRules` pluralization; Ukrainian and English contract amount-in-words; KMU Resolution No. 55 transliteration; long-word pseudo-localization) and the `NaturalDateInput` component across all seven adapters.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add seven data-display and diagram components across `@umstack/core` and all seven framework adapters (`web`, `remix`, `react`, `vue`, `svelte`, `solid`, `angular`), each with its own subpath export and stylesheet:

  - `OrgChart` (`org-chart`): interactive organization chart with search, RTL keyboard navigation, and vertical/horizontal layouts.
  - `FlowDiagram` (`flow-diagram`): approval-route flow diagram with stages, parallel branches, routes that return to an earlier step, and step details.
  - `ComparisonTable` (`comparison-table`): side-by-side plan/version comparison table with differences-only filtering, sticky headers, and collapsible groups.
  - `PivotTable` (`pivot-table`): multidimensional pivot table with hierarchical row groups, totals computed from the records, `locale`, sorting, aggregation switching, and automatic row virtualization.
  - `CommentThread` (`comment-thread`): nested comment discussion with inline reply forms that keep the text until a slow save succeeds, safe text and links, and thread/comment resolved states.
  - `ActivityFeed` (`activity-feed`): chronological activity feed that joins similar adjacent events of one day into expandable groups, with filtering and pagination.
  - `SeatMap` (`seat-map`): interactive seat map and 2D floor plan with zoom controls, 2D keyboard navigation, accessibility markers, and native form participation.

  React, Remix, Vue, Svelte, and Angular send their content in the server HTML. Focus, typed text, and scroll position stay when the data changes.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add six charts to every adapter: `Histogram`, `ScatterChart`, `Gauge`, `FunnelChart`, `Treemap`, and `LiveChart`.

  - `zoomable` lets readers zoom and move with Ctrl or ⌘ and the wheel, two fingers, a drag, the keyboard, or buttons. The plain wheel and one finger still scroll the page.
  - `exportable` saves a chart as SVG, PNG, or CSV. The CSV holds raw numbers, follows the separators of `locale`, and neutralizes formulas.
  - `InteractiveChart` gives line, bar, area, combo, and donut charts the same zoom and export. `LineChart` and the others stay as small as before.
  - `LiveChart` keeps its axis steady while data arrives, and readers can pause it. `LiveChartBuffer` keeps the rolling window.
  - `@umstack/core` exports the helpers behind them, such as `ChartZoomController`, `chartTableToCsv`, and `downloadChartPng`.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add six components for code and text to all seven adapters. All of them treat their text as untrusted, and their content is in the server HTML:

  - `JsonViewer` shows JSON as a tree with search and keeps long numbers as written.
  - `LogViewer` filters by level and text, and follows the end until the reader scrolls up.
  - `CodeBlock` shows colored code with line numbers and marked lines.
  - `MarkdownViewer` shows Markdown by the CommonMark rules, with tables and task lists. HTML stays text.
  - `FormulaViewer` shows a part of LaTeX math as native MathML, and the source text of everything else.
  - `ExpandableText` shortens long text behind a "Show more" button. Find-in-page still finds all of it.

  `@umstack/core` also exports `parseMarkdown`, `sanitizeMarkdownUrl`, `highlightCode`, `parseLineRange`, `parseFormula`, `renderView`, `firstView`, and a controller for each component. [Code and text viewers](https://github.com/andrew-shpak/umstack/blob/main/docs/components/code-and-text.md) lists the supported Markdown and LaTeX, and the limits.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add stacked and 100%-stacked bar layouts to `BarChart`, new `AreaChart` (single and stacked), `ComboChart` (bars and lines with optional clearly labelled second axis), and `SmallMultiples` (shared scale) components across all seven adapters, plus target lines, marked ranges, and position-aligned previous-period comparison with signed differences in the legend, readout, and data table.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add ten parts to every adapter: `ConfirmPopover`, `SelectionBar`, `UnsavedChangesBar`, `ConnectionBar`, `ShortcutSheet`, `SessionWarning`, `CookieConsent`, `NotificationCenter`, `SwipeActions` and `PullToRefresh`.

  - `Modal` and `Drawer` accept `nonModal` for a panel that leaves the page usable. `Modal` accepts `movable` and `fullScreenOnMobile`. `Modal`, `Drawer` and `AlertDialog` accept `queue`, so that two dialogs never open at once.
  - `CommandPalette` has pages of commands (`children`), recent commands (`showRecent`) and favourites (`allowFavorites`), which `storageKey` keeps between visits.
  - `Modal`, `Drawer` and `AlertDialog` stay open when someone cancels the file picker of a field inside them, or presses Escape to cancel text composition.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add the app navigation component family (`AppFrame`, `BottomNav`, `TabBar`, `TableOfContents`, `PageHeader`, `AccountSwitcher`, `NavigationProgress`, `MegaMenu`, and `HelpPanel`), icon-rail folding on `SidebarNav`, and an overflow path menu (`maxItems`) on `Breadcrumbs` across every adapter.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add the shared DST-aware event layout engine (`event-layout`) and five scheduling components (`EventCalendar`, `Timetable`, `AgendaList`, `GanttChart`, and `ResourcePlanner`) across `@umstack/core` and all seven framework adapters, with keyboard, menu, and pointer rescheduling, RTL support, and conflict indicators. A move can be refused, or answered later with a promise, and the result is announced. Every framework adapter renders the schedule on the server.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Add two components to all adapters:

  - `RichSelect` (`rich-select`): a form field with pictures, second lines, groups, search, and one choice or several.
  - `VirtualTable` (`virtual-table`): a table that keeps only the rows in view in the page, with sorting, selection with Shift ranges, a sticky first column, row actions, and rows that load on demand.

  `@umstack/core` also exports `h()`, which describes the content of a cell without HTML from a string.
- **angular, core, mcp, react, remix, solid, svelte, vue, web:** Screen readers now get at most one live message a second from components whose text changes quickly: Autocomplete, MultiAutocomplete, CommandPalette, TransferList, TreeSelect, PhoneField, MoneyField, NaturalDateInput, Carousel, SnapRow and ChatMessageList. The last message is always spoken, and failures do not wait.

  `Announcer`, `useAnnouncer` and `injectAnnouncer` accept `minInterval` and `assertiveMinInterval`, and `announce` accepts `{ immediate: true }`. `Announcer` also has `clear()`.

  Built-in error texts now say how to fix the problem, for example "This date is unavailable. Choose another date." Change your tests if they compare the old English texts.

  The time marks of `AudioPlayer` are now spoken in the order you see them (“0:03 Vector basis”), its list of marks is named after the recording, and `ImageGallery` thumbnails include their caption in the spoken name.

  Core exports helpers for checking your own texts: `checkLabelInName`, `labelInNameMatches`, `normalizeAccessibleText`, `checkErrorMessage` and `formatErrorMessage`.
- **angular, core, react, remix, solid, svelte, vue, web:** Add 12 form-basics components across `@umstack/core` and all seven framework adapters (`web`, `react`, `remix`, `vue`, `svelte`, `solid`, `angular`): `TagInput`, `RepeatableRows`, `CascadingSelect`, `PasswordField`, `ChoiceCards`, `SurveyGrid`, `Rating`, `UnitField`, `UkrainianNameField`, `AddressField`, `ConsentField`, and `SlugField`.

  - `RepeatableRows` accepts your own content for each row (`renderRow`, the `row` slot in Vue, `#row` in Angular). Spread `repeatableControl(row, name)` on each control, and its value is copied, moved, reset, and submitted with the row.
  - `UnitField` keeps numbers as exact decimal strings and reads the decimal mark of `locale`.
  - `PasswordField` never writes the password to an attribute. The `um-value-change` event of `um-password-field` has no password in it, so read `value` from the element.
  - `ConsentField` submits the version and the SHA-256 hash of the exact text only when the reader agreed to it.
- **angular, core, react, remix, solid, svelte, vue, web:** Add `Carousel` and `CarouselSlide` with native scroll snapping, optional looping, rotation, vertical layout, mouse dragging, and thumbnails.
- **angular, core, react, remix, solid, svelte, vue, web:** Add `ChatMessage` and `ChatMessageList`. Messages have an author, avatar, time, status, actions, and sources. The list follows new text only while the reader is at the end, keeps their place when older messages load, and announces a streamed answer once.
- **angular, core, react, remix, solid, svelte, vue, web:** Add `ColorPicker`, built on the native color input, with a typed value, optional opacity, and swatches.
- **angular, core, react, remix, solid, svelte, vue, web:** Add `TreeView` with keyboard navigation, single or multiple selection, and children loaded on demand.
- **angular, core, react, remix, solid, svelte, vue, web:** Add accessible `LineChart`, `BarChart` and `DonutChart`, with keyboard reading, a data table, and the `--um-chart-1` to `--um-chart-8` tokens.
- **angular, core, react, remix, solid, svelte, vue, web:** Add full library localization across `@umstack/core` and all seven adapters (`I18nProvider` / `provideI18n` / `provideUmI18n` / `<um-locale>`), cached locale formatters (`useLocale`, `useDateFormatter`, `useNumberFormatter`, `useListFormatter`, `useRelativeTimeFormatter`, `useCollator`, `useFilter`), built-in tree-shakeable language packs (`@umstack/core/locales/en`, `/uk`, `/pl`, `/de`), locale-aware number/date input handling, and RTL propagation into portaled and top-layer overlays.

  Every built-in text of the components follows the provider, including the schedule, diagram, table, chart, code, media, and date field components. A text prop still wins, and without a provider or a language pack the texts stay English. `NaturalDateInput` reads dates, weekdays, and words such as "tomorrow" in the language of the page, and `RepeatRule` writes its sentence in it. Components that worked in React Server Components still do, with English built-in texts there.
- **angular, core, react, remix, solid, svelte, vue, web:** Add the small-display component suite and shared relative-time helper across `@umstack/core` and all seven adapters: `RelativeTime`, `Countdown`, `CountUp`, `Meter`, `StatusDot`, `ReactionBar`, `ResultPage`, `ErrorPage`, `SettingsList`, and `Watermark`. All of them render on the server. The language is `en-US` unless you set `locale`, and other languages need their own `labels`. `Watermark` is a reminder, not a security feature.
- **angular, core, react, remix, solid, svelte, vue, web:** Support right-to-left pages and sections: components follow the nearest `dir`. In right-to-left content, `left` and `right` placements mean start and end. Fixes Tabs arrow keys, ScrollShadow edges, and Pagination arrows there.
- **angular, core, react, remix, solid, svelte, vue, web:** Use new browser features, each with a fallback for older browsers.

  - **Dialogs:** a button with `commandfor` and `command="show-modal"` opens Modal, Drawer and AlertDialog through your open state. `onOpenChange`, `update:open` and `um-open-change` can now report `true`. Svelte dialogs accept `id`, Angular dialogs accept `dialogId`, and Web dialogs accept `dialog-id`. Call `connectCommandInvokerFallback()` for older browsers.
  - **Select:** `styledPicker` (`styled-picker` in Web) styles the native list of options where the browser allows it.
  - **Popover and Dropdown (Web):** `um-open-change` has a `source`, the button that opened the popup. `lastInvoker` returns the same button.
  - **Chip and Badge:** take `--um-variant` and `--um-color` from a container.
  - **Card and Accordion:** one inside another keeps its own radius and spacing.
  - **New in core:** `SearchHighlightController`, `PopoverSourceTracker`, `runViewTransition`, `HistoryDirectionTracker`, `syncContainerStyleFallback`, `detectBrowserFeatures`, `createSvgIcon`, `createTrustedHtmlPolicy` and `AdoptedStyleManager`.
  - **Strict Content Security Policy:** the Web, Remix and Angular packages write fewer blocked styles and no HTML from strings. `docs/strict-csp.md` lists what does not work yet.
- **angular, core, react, remix, solid, svelte, vue:** Add 11 interaction primitives to `@umstack/core` and matching `use*` / Angular `inject*` hooks across all framework adapters: multi-row Shift-range selection (`useRowSelection`), roving focus (`useRovingFocus`), non-modal focus trap (`useFocusTrap`), stacked iOS-safe scroll lock (`useScrollLock`), visual viewport tracking (`useVisualViewport`), long press with move cancel and keyboard support (`useLongPress`), scroll-safe swipe detection (`useSwipe`), mouse/touch/keyboard dragging with live-region announcements (`useDrag`), page-wide file drop (`usePageDrop`), clipboard image paste (`usePasteImage`), and closing-animation presence (`usePresence`).
- **angular, core, react, remix, solid, svelte, vue:** Add 20 framework-independent state and browser capability primitives to `@umstack/core` with matching `use*` hooks in React, Remix, Vue, Svelte, and Solid and `inject*` functions in Angular:

  - Form & async state: `useUnsavedChanges`, `useFormDraft`, `useAsyncAction`, `useDelayedLoading`, `useUndoRedo`, `useTableUrlState`
  - Browser & viewport observers: `useNetworkStatus`, `useInViewport`, `useScrollPosition`, `useFullscreen`, `usePageVisibility`, `useIdle`, `useCountdown`, `useCrossTabState`, `useThrottledCallback`, `useObjectUrl`
  - Device actions & speech: `useShare`, `usePrintSection`, `useSpeechSynthesis`, `useDictation`

  Form drafts never keep passwords, card data, one-time codes, hidden inputs or files, and expire after 7 days unless you set `maxAgeMs`. Dictation does not open the microphone until the person agrees when the browser sends sound to a server. The hooks are independent, so an application ships only the ones it imports.
- **angular, core, remix, vue, web:** Use umstack with more frameworks:

  - `@umstack/vue/nuxt` is a Nuxt 4 module. It imports the components and composables by itself and adds the styles.
  - `ng add @umstack/angular` adds `@umstack/core`, the stylesheet and, if you want, a light or dark theme to an Angular application.
  - `@umstack/web` has one file for pages without a bundler, `dist/umstack.cdn.js`. It holds every `um-*` element and the styles, and works under a strict style policy.
  - `um-input-otp` and the Remix `InputOTP` take a `name`, so a plain HTML form sends and resets the code.
  - The Vue `Select` shows the selected option in server-rendered HTML.
  - `import '@umstack/core/css'` passes the type check of TypeScript 6 and 7.
- **cli, oxlint-plugin:** Add developer tools.

  - `library doctor` finds wrong versions, double packages and missing styles.
  - `library init` adds the shared styles and a theme with your color to a project.
  - `library codemod heroui` and `library codemod react-aria` convert components to `@umstack/react`. Code that cannot keep its meaning stays unchanged and is listed.
  - `library report` shows which application uses which component, prop and version.
  - `library snippets` adds snippets to VS Code.
  - New lint rules: `no-raw-colors`, `no-nested-interactive` and `no-deprecated-props`. The first and the last only warn in the recommended config.
- **cli:** Add `library migrate`, which previews or applies code changes for breaking changes.
- **core:** Add `@umstack/core/testing`: helpers for tests of applications that use any umstack adapter, such as `chooseInSelect`, `pickDate`, `chooseInAutocomplete`, `selectTab`, `chooseMenuItem`, `openDialog`, `fillField` and `submitForm`. They act like a person, with the pointer, the keyboard and the focus, find controls by their visible text in any language, and fail with a clear message when a control is hidden, disabled or not the only one that fits.
- **core:** Add seven ready themes: ocean, forest, sunset, grape, rose, graphite and high contrast. Import `@umstack/core/css/themes/ocean` after `@umstack/core/css`, or use `createPresetTheme()` and `formatPresetThemeCss()` to apply one while the app runs or to a part of a page.
- **mcp:** Add the `find_component` and `check_code` read-only MCP tools (`check_code` reads imports, props, HTML attributes and Remix `setup`; `find_component` understands English and Ukrainian), the `umstack://props` machine-readable props manifest resource, the `@umstack/mcp/tools` subpath export, and dedicated consumer skills for React, Vue, Svelte, and Angular (`umstack-react`, `umstack-vue`, `umstack-svelte`, `umstack-angular`) alongside an updated `umstack-components` skill.
- **oxlint-plugin:** Add Oxlint rules for umstack mistakes that TypeScript accepts, in React, Remix and Solid.
- **remix, vue:** Fix the published types. Vue components were typed as `any` in applications, so wrong props were not reported; TypeScript may now show errors that were hidden. The Remix types also resolve with `moduleResolution: node16` and `nodenext`.

### Fixes

- **angular, core, react, remix, solid, svelte, vue, web:** Default error texts now say how to fix the problem, for example "Not copied. Try again". ImageCropper and ImageAnnotator can be used without dragging: click where the frame or the shape should go.
- **angular, core, react, remix, solid, svelte, vue, web:** Fix differences between the adapters that a comparison of their HTML found:

  - Angular: links in `Breadcrumbs` have their text again, and `title="undefined"` and empty placeholders are gone.
  - Web: `um-link`, `um-toggle-button`, `um-chip`, `um-alert` and the parts of `um-card` keep their content when they move in the page. A switch without a color has the primary color when it is on.
  - Vue: the outline of `Badge` is visible by default, and the clear button of `Textarea` is hidden while the field is empty.
  - React, Solid and Angular: toasts stay above an open modal dialog.
  - `ToggleButtonGroup`, the calendar popup of `DatePicker`, closed navigation menus, upload hints and the texts of clear buttons are announced the same way in every adapter that has them.
  - Toasts and suggestion lists work in jsdom, which has no popovers.
- **angular, core, react, solid, svelte, vue:** DatePicker works without a mouse: Down, F4 or Space opens the calendar from the field, and Escape closes it and returns to the field. Before, no key opened or closed it. It also lets people pick the last allowed day in places where the clock changes at midnight.
- **angular:** Show the text of `um-breadcrumb-item` when it is a link. Fields without a `name` no longer submit a value called `null`: `um-switch`, `um-textarea`, `um-slider`, `um-number-input`, and `um-upload`.
- **cli:** Switch the migration parser from `@babel/parser` to the Rust-based `oxc-parser`.
- **core, web:** Reduce repeated allocations, text-folding, and linear scans in hot paths across `@umstack/core` and `@umstack/web` by adopting `WeakMap` folded-text caches (`CommandPaletteState`, `AutocompleteState`), `Set` and single-lookup `Map` structures (`interact-outside`, `file-viewer`, `tree-select`, `date-field`, `phone-field`, `money-field`, `chat-message`, `a11y`, `dialog`, and web elements), `TypedArray` flat `Float64Array`/`Int32Array` buffers (`text-diff`), and DOM cleanup on `ChatMessageListController.disconnect()`.
- **mcp:** The `umstack-remix` and `umstack-solid` skills now use `find_component` and `check_code`, `umstack-remix` explains the shared hooks, and the skills no longer point to files or commands of the umstack repository.
- **react:** Keep `CommandPalette`, `ProductTour` and `FeatureHint` up to date in applications that compile them with React Compiler. Every component that keeps its state outside React now opts out with `'use no memo'`.
- **solid, svelte, vue:** Restore initial values on native form reset in Vue `Input`/`Textarea` and Svelte `Input`/`Textarea`/`Upload`, restore rejected controlled edits in Vue `Input`/`Textarea`, and keep Solid `RadioGroup`/`Radio` DOM selection synchronized on controlled rejection without triggering uncommitted-input warnings.
- **web:** Keep the content of `um-chip`, `um-alert`, `um-link`, `um-toggle-button`, `um-card-header`, `um-card-body` and `um-card-footer` when they move in the page. A chip in a table cell no longer appears empty.

## 0.1.0

The starting point of this changelog. Work before 2026-12-24 has no separate notes; its reasons are
in [docs/decisions/](docs/decisions/).

- **core:** shared styles, theme tokens and behavior without a framework dependency.
- **web, remix, react, vue, svelte, solid, angular:** the component set as custom elements and as
  native HTML adapters for six frameworks.
- **cli:** copies the Remix `counter` and `toggle` starter templates.
- **mcp:** a read-only component catalog for coding agents, with the consumer skills.
