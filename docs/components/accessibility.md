# Accessibility

All component families share the keyboard-focus and forced-colors baseline in
`@umstack/core/css/a11y`. The aggregate `@umstack/core/css` and core runtime entry
include it. Applications importing only individual CSS files should also import:

```ts
import '@umstack/core/css/a11y'
```

This baseline covers actions, form controls, collections, navigation, overlays,
feedback, and layout components. It preserves native elements and existing
keyboard controllers. Decorative layout elements do not need artificial ARIA
roles or labels.

## Names and descriptions

Prefer visible text and associated labels. Icon-only actions need an explicit
`aria-label` or `aria-labelledby`. A tooltip is supplementary description, not a
replacement for the button's name.

```html
<p id="email-help">Use your work address.</p>
<um-input label="Email" type="email" aria-describedby="email-help"></um-input>
<um-button icon-only aria-label="Close dialog">×</um-button>
```

The Web controls forward `aria-label`, `aria-labelledby`, and `aria-describedby`
to the native input, button, link, table, form, or group. Author descriptions are
merged with built-in help/error descriptions and removed when the corresponding
attribute is removed. Group elements that are themselves semantic keep the
attributes on the host. Names belong on the control, not an arbitrary wrapper.

React, Remix and Solid use hyphenated naming props. Svelte also accepts
hyphenated props. Vue fields declare `ariaLabel`, `ariaLabelledby`, and
`ariaDescribedby`; templates can use their kebab-case forms. Angular exposes
`aria-label`, `aria-labelledby`, and `aria-describedby` input aliases on the
updated controls. Consult each component's exported props: adapters retain
different component availability and behavior.

The input, textarea, number-input, slider, and upload updates associate visible
labels with stable native control IDs. Fields merge explicit descriptions with
built-in feedback. Use application-specific labels for multiple controls of the
same kind. Table names go on the native table. Modal headings and body text
should use the existing dialog title/description associations.

Select forwards explicit names and descriptions to the native combobox across
all seven adapters. The author’s description remains associated when the field
switches between its instructions and an error. See the [Select guide](select/AGENTS.md)
for framework examples.

React and Solid Tabs use the first enabled tab as the initial selection when
the application omits a selection. Each tab exposes its selected state and the
matching panel. A controlled owner with an unavailable selection still has a
keyboard entry point. See the [Tabs guide](tabs/AGENTS.md).

Tooltips describe their focusable descendants, including controls added after
mount, and release those associations on disable or disposal. Existing
application descriptions remain attached.

## Component families

| Family | Components | Contract to preserve in application composition |
| --- | --- | --- |
| Actions | Button, ButtonGroup, ToggleButton, ToggleButtonGroup, CopyButton, Link, NavLink | Meaningful names, native activation, disabled/busy/pressed states |
| Fields | Input, SearchInput, Textarea, NumberInput, Slider, Checkbox, CheckboxGroup, Radio, RadioGroup, Switch, ColorPicker, SignaturePad, TransferList, TreeSelect, PhoneField, MoneyField, MaskedInput, Upload, InputOTP | Labels, descriptions, invalid/required state, form behavior |
| Editable text | EditableText | A label or `aria-label`, a button that is named after the text, focus that returns to it, keys of an input method, and a typed text that survives a failed save; see [EditableText](editable-text.md) |
| Selection and dates | Select, Autocomplete, MultiAutocomplete, Calendar, DateInput, DatePicker | Names, focus ownership, selection, existing arrow-key and Escape behavior |
| Navigation | Accordion, Tabs, Breadcrumbs, Navbar, Pagination, Stepper | Disclosure/selected/current state and names for each navigation region |
| Kanban | Kanban | Board, column and card names, keyboard moves, a menu with the same moves, spoken updates, and focus that follows a moved card; see [Kanban](kanban.md) |
| Chat | ChatMessageList, ChatMessage | List name, stable message keys, a `streaming` status that is removed when the answer is complete, and translated labels; see [Chat message](chat-message.md) |
| Carousel | Carousel, CarouselSlide | Region name without the word "carousel", slide names, focus in off-screen slides, and a visible pause button for rotation; see [Carousel](carousel.md) |
| DiffViewer | DiffViewer | Region and table name, signs and hidden words around changes, focus on fold and change buttons, and announced positions; see [Diff Viewer](diff-viewer.md) |
| Code and text | JsonViewer, LogViewer, CodeBlock, MarkdownViewer, FormulaViewer, ExpandableText | Names for the tree, log, code and formula, one tab stop in the JSON tree, level names besides color, new log lines announced once per pause, marked lines in words, heading levels that fit the page, and focus that stays on the button; see [Code and text](code-and-text.md) |
| File viewer | FileViewer | Region and file names, image `alt`, focus on the pressed button at either end, focusable scroll area, and announced moves, failures, and downloads; see [FileViewer](file-viewer.md) |
| Collections | Table, Listbox, Menu, Dropdown, TreeView and compound parts | Native table structure or collection roles, headers, names, disabled items |
| Overlays | Modal, Drawer, AlertDialog, CommandPalette, ProductTour, FeatureHint, Popover, Tooltip and compound parts | Trigger relationships, titles, descriptions, existing focus restoration and dismissal |
| Feedback | Alert, Toast, ToastRegion, Spinner, Progress, ProgressCircle, EmptyState, Stat | Meaningful status text; avoid repeated or redundant announcements |
| Content and layout | Avatar, AvatarGroup, User, Image, Badge, Chip, Card, Code, Kbd, Snippet, ScrollShadow, Divider, Spacer, Skeleton and compound parts | Useful image alternatives, decorative hiding where appropriate, visible focus for interactive content |

## Live messages, error copy, and drag alternatives

- **Limited live messages (`Announcer`):** `minInterval` and `assertiveMinInterval` set the shortest time between two messages. In between only the newest message is kept, and it is always spoken. `{ immediate: true }` skips the wait, and `clear()` drops a waiting message. The limits are off by default. Components whose text changes quickly (search results, formatted values, slides, chat) already speak at most once a second.
- **Label in name (`checkLabelInName` / `labelInNameMatches`):** Visible text on interactive controls must appear inside the spoken accessible name so voice-control users can activate controls by reading them aloud.
- **Plain error messages (`formatErrorMessage` / `checkErrorMessage`):** State what is wrong and how to fix it in plain words. Avoid raw error codes, developer jargon, or bare dead-end labels such as `"Invalid selection."`. `pnpm check:error-messages` reads the texts of core, every adapter and the examples.
- **Single-pointer alternatives to dragging:** Every component that handles dragging (`Kanban`, `Carousel`, `FileUpload`, `FileViewer`, `ImageCompare` and `SignaturePad`) provides a single-click or text alternative. The drag, swipe and page-drop helpers have no interface, so your application adds the button.

## Verification limits

The accessibility regression suites mount real controls in jsdom for React,
Remix, Vue, Svelte, Solid and Web Components. They cover name forwarding, label
and description associations, dynamic updates, and cleanup. Core tests cover
ID merging, tooltip bindings, announcer rate limiting, label-in-name matching,
plain error message validation, and single-pointer drag alternatives. The
compiled Angular Select regression mounts the published entry and checks native
names and descriptions.

The shared stylesheet is source-tested for focus and forced-colors coverage.
Playground tests mount every component page with its live Web Components example
in jsdom. They check headings, page regions and spoken names in English and
Ukrainian, and press every key that a keyboard table gives to the component.
Each page shows the results. Keys handled by the browser and everything that
needs layout stay "Not checked" there until a browser run is recorded.

`scripts/check-drag-alternatives.mjs` and `packages/core/src/__tests__/drag-alternatives.test.ts` check that every
draggable component has a single-pointer alternative.

Chromium Playwright specs cover axe WCAG A/AA scans (`e2e/accessibility-scan.spec.ts`),
keyboard/focus/forced-colors/reduced-motion interactions (`e2e/accessibility-browser.spec.ts`),
24px minimum target sizes (`e2e/accessibility-targets.spec.ts`), 400% zoom / 320px
reflow (`e2e/accessibility-reflow.spec.ts`), WCAG 1.4.12 text spacing
(`e2e/accessibility-text-spacing.spec.ts`), label-in-name
(`e2e/accessibility-label-in-name.spec.ts`), and screen headings/regions
(`e2e/accessibility-landmarks.spec.ts`). High-contrast and reduced-motion visual
checks live in `e2e/visual/accessibility.visual.ts` (`pnpm test:visual:a11y`).
Documented exceptions are centralized in [exceptions.json](../accessibility/exceptions.json).

Voice control on Windows and macOS ([voice-control.md](../accessibility/voice-control.md))
and single-switch scanning on iOS and Android phones ([switch-control.md](../accessibility/switch-control.md))
require real devices and human testers; results are recorded in
[manual-results.json](../accessibility/manual-results.json) and surfaced on each
playground component page.
