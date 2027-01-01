# Native HTML component audit

Reviewed the public component families of all seven adapters on 2026-11-13. This is a semantic/implementation review, not a claim of complete interaction parity between adapters.

## Rule

Build on the HTML element that supplies the behavior whenever the public contract fits it. Use CSS for appearance and JavaScript for the behavior HTML does not provide. A custom-element host or framework component is fine when its rendered control is native. Adding an ARIA role alone does not implement keyboard, focus, validation, or form behavior.

## Inventory

| Component families | Native foundation and review result |
| --- | --- |
| Button, ButtonGroup | `button` for actions, `a` for links; a grouping container is appropriate. Every adapter renders these controls directly. |
| Input, SearchInput, Textarea, NumberInput | `input` / `textarea`; preserve native names, labels, validity and disabled behavior. Number steppers use buttons. |
| Checkbox, CheckboxGroup, Radio, RadioGroup, Switch | Native checkbox/radio inputs; `fieldset`/`legend` for CheckboxGroup. Radio/Switch containers provide grouping and styling. |
| ColorPicker | Native color input for the popup, plus a text input, optional `input type="range"` for opacity, and swatch buttons with `aria-pressed`. See [ColorPicker](color-picker.md). |
| MaskedInput | Native text input that the browser edits first, plus a hidden input with the raw value. See [MaskedInput](masked-input.md). |
| SignaturePad | `button` for undo and clear, and a text input that is the equal alternative to drawing. The pad is an SVG image with pointer events, because HTML has no drawing control. See [SignaturePad](signature-pad.md). |
| PhoneField | `input type="tel"` for the number, a `button` that opens a popover with a search input (`role="combobox"`) and a listbox of countries, and a hidden input with the international number. See [PhoneField](phone-field.md). |
| MoneyField | Text input with `inputmode="decimal"`, a native `select` when the currency can change, and step buttons. `input type="number"` cannot show grouping or a currency's decimal places. See [MoneyField](money-field.md). |
| MentionField | Native `textarea`, and a popover listbox while a name is typed. See [pickers](pickers.md). |
| FilterBuilder | Native `select`, `input`, and `button` elements for each condition, and a form input with the filter as JSON. See [pickers](pickers.md). |
| CountryPicker, LanguagePicker, TimeZonePicker, CurrencyPicker, EmojiPicker | A `button` that opens a popover with a search input and a listbox or a grid, and a form input with the code. A native `select` has no search. See [pickers](pickers.md). |
| Slider | `input type="range"`; do not replace its native keyboard behavior with an ARIA slider. |
| Select | **Changed:** visible `select`/`option` in all seven adapters, replacing simulated combobox/listbox pickers and hidden form surrogates. |
| Autocomplete, MultiAutocomplete | Native text input plus ARIA listbox and native selected-value form fields. Keep the custom suggestion layer: filtering, async results and removable multiple selections exceed the single-choice Select contract. |
| InputOTP | Native inputs; retain segmentation and focus movement. |
| DateInput, Calendar, DatePicker | Native inputs, calendar table, select/button navigation and Popover API. Segmented dates, unavailable dates and international calendars require custom composition; a plain date input would change the contract. |
| Form | Native `form`. |
| Modal, Drawer, AlertDialog | Native `dialog` and shared lifecycle/controller. `alertdialog` adds semantics without replacing modal behavior. |
| CommandPalette | Native `dialog` with the shared controller, a native text input as the combobox, and an ARIA listbox. No native element offers a searchable, grouped list of actions. |
| ProductTour, FeatureHint | Native Popover API in manual mode with native buttons. The tour card is a non-modal ARIA dialog, because native `dialog` offers no top layer without making the page inert. |
| Accordion, AccordionItem | Native `details` / `summary`, with collection state layered on top. Vue and Svelte also use `<details name>` for single selection. |
| Popover, Tooltip, Dropdown | Native Popover API and native invoker where appropriate. Tooltip retains hover/focus timing and accessible description association. |
| DropdownItem | **Changed:** native `button type="button"` with real disabled behavior. Content is a label/icon, not another interactive control. |
| Menu, MenuItem, MenuSection | ARIA composite: preserve its explicit contract for embedded interactive descendants. Wrapping the whole item in a button would create invalid nested controls. |
| MenuDivider, Divider | **Changed:** MenuDivider uses `hr` across adapters; Divider already does. |
| Listbox, ListboxItem, ListboxSection | ARIA composite for rich, multi-selection and range-selection items. Simple single-choice form selection belongs in Select. |
| TreeSelect | A button with the `combobox` role opens a native popover with a TreeView. A hidden native `select` carries the form value and browser validation. See [TreeSelect](tree-select.md). |
| TreeView | ARIA composite: HTML has no tree with selection and levels. Use `details` or SidebarNav for a plain disclosure list. |
| ImageCropper, CameraCapture, VoiceRecorder, ImageAnnotator | A native file input with native buttons, sliders, `<video>`, `<audio>` and `<img>`. The input keeps the label, `required` and the error, and the finished file is added in the form's `formdata` event. See [media fields](media-fields.md). |
| BarcodeScanner | A native text input with buttons for the camera and for a picture. See [media fields](media-fields.md). |
| TransferList | Native search inputs, checkboxes and buttons around two multi-select ARIA listboxes. `select multiple` cannot be used by touch in the same way, show descriptions, or keep a disabled option readable. See [TransferList](transfer-list.md). |
| Tabs, TabList, Tab, TabPanel | Native tab buttons plus ARIA tab relationships; HTML has no native tab-panel widget. Vue and Svelte hide inactive panels with the native `hidden` attribute. |
| Table, TableHeader, TableBody, TableRow, TableColumn, TableCell, TableFooter | Native table structure, with layout containers only outside the table. |
| Navbar, NavbarBrand, NavbarContent, NavbarItem, NavbarMenu, NavbarMenuToggle | Semantic page/header containers and native toggle buttons; retain links supplied as content. |
| Breadcrumbs, BreadcrumbItem, Pagination, NavLink | Native `nav`, lists, links and buttons. |
| Progress, ProgressCircle | **Changed:** one native `progress` supplies accessible progress state in every adapter. Existing CSS/SVG tracks are presentation, preserving stripes, animation and ring styling. |
| Upload | Native file input with labels/buttons and optional drop behavior. |
| ToggleButton, ToggleButtonGroup, CopyButton | Native buttons; clipboard behavior and pressed/group state are enhancements. |
| Image, Avatar, AvatarGroup, User | Native images plus fallback/content/group containers. |
| Code, Kbd, Snippet | Native `code`, `kbd`, `pre` and copy button. |
| Stat | Native `dl`, `dt`, `dd` where implemented. |
| Kanban | Native lists and buttons, and a popover with the ARIA menu pattern for "Move to…". HTML drag and drop is not used, because it has no touch or keyboard support. |
| ChatMessageList, ChatMessage | Native `section`, scroll container, `article`, `time`, `ol`, links, and buttons. HTML has no log that waits for a complete message; core adds the scroll position and a separate live region. |
| Carousel, CarouselSlide | Native `section`, scroll container with CSS snap points, and buttons. HTML has no carousel control; core adds position, indicators, and optional rotation. |
| DiffViewer | Native `table`, `del`, `ins`, and buttons. HTML has no comparison control; core compares the texts and fills the table. |
| JsonViewer, LogViewer | Native buttons, search fields, and a scroll container. HTML has no tree or log control; core adds the ARIA tree pattern, filters, and following the end. |
| CodeBlock, MarkdownViewer | Native `pre`, `code`, headings, lists, and tables, built from text. |
| FormulaViewer | Native MathML. HTML has no formula language; core reads a part of LaTeX. |
| EditableText | Native button, text input, and buttons. HTML has no text that is edited in place (`contenteditable` has no value, no `required`, and accepts formatting); core adds the switch, saving, and focus. |
| ExpandableText | Text and a button. `details` cannot show the first lines of its content, so core adds the state, and `hidden="until-found"` keeps the rest findable. |
| FileViewer | The browser's PDF viewer in an `iframe`, `img`, `pre`, buttons, and a download link. Panning is native scrolling. Core adds loading, zoom, rotation, and safe object URLs. See [FileViewer](file-viewer.md). |
| Stepper, StepperItem | Native navigation/list/buttons plus current-step state. |
| Card, CardHeader, CardBody, CardFooter | Structural container, `header` and `footer`. A card can contain actions; turning the whole container into a button is invalid for interactive descendants. `pressable` styling alone is not an action API; use an actual button/link for the action. |
| Alert, Toast, ToastRegion | Status/alert semantics on containers, with native dismiss buttons; HTML has no matching notification control. Remix, Vue, and Svelte toast regions use a manual popover for the top layer. Vue and Svelte mark a leaving Alert or Toast `inert`. |
| Badge, Chip, EmptyState, ScrollShadow, Skeleton, Spacer, Spinner | Presentation/status containers; native dismiss buttons where applicable. There is no more specific HTML control to substitute. |

Not every family is exported by every adapter. Framework adapters do not need `@umstack/web` or custom-element registration.

## Changed contracts

Select keeps its value, appearance, label, helper, clearable and selection callback APIs. The browser now owns picker placement, opening/closing, keyboard navigation, touch UI and typeahead. Internal `.select-listbox`, `.select-option` and custom popup state are no longer public customization targets. The native field is `.select-native` inside the existing styled wrapper. React and Solid DropdownItem event/ref types now describe the native button. The clear button is keyboard reachable and never submits the form.

`styledPicker` (`styled-picker` in Web, `setup.styledPicker` in Remix) gives the native list of options the look of the library. It uses `appearance: base-select`, which Chrome 135 and Safari 27 have. Other browsers show the system list, so do not rely on the look. The value, form behavior and keyboard stay native.

Select supports `aria-label`, `aria-labelledby`, and `aria-describedby` in all seven adapters. Use `label` for a visible label or `aria-labelledby` to reference existing visible text. The native select receives these attributes and combines external descriptions with its active helper or error. Vue also accepts the equivalent camel-case props `ariaLabel`, `ariaLabelledby`, and `ariaDescribedby`.

Native form values are synchronized before selection callbacks. Disabled fields are excluded from submission; required validation runs on the actual visible field. Accepted resets restore the initial default without a selection callback; cancelled resets preserve the value. Remix/React/Solid controlled values remain owned by the caller. Vue/Svelte/Angular keep their existing model/binding conventions.

Native progress starts at zero, so public `min`/`minValue` and `max`/`maxValue` ranges are converted to a clamped 0–100 percentage. An indeterminate control omits `value` completely. `ProgressCircle` accepts `label` for an accessible task name; its default name is “Progress”. Web circular updates retain authored content instead of nesting the previous generated circle.

## Verification boundaries

Core tests cover numeric normalization and native Select state/form ownership. Mounted Web, Remix, Vue, Solid and Svelte regressions cover the corresponding native controls; type and build checks cover all adapters. Browser picker interaction, actual Popover/dialog focus behavior, visual layout and screen-reader behavior require browser verification. These are not established by jsdom or static type checks.

Select accessibility tests mount all seven adapters, including Angular's compiled package. The Chromium playground test checks the combobox's computed name and description, focus, and submitted value as validation changes.

## 2026-12-24 Core, Web & Remix native HTML/CSS review

Reviewed `packages/{core,web,remix}/src` against current HTML and CSS features (`dialog`, `popover`, `details[name]`, `select`, `input` types, form-associated behavior, `inert`, CSS anchor positioning, scroll-driven animations, `field-sizing`, `:user-invalid`, and `content-visibility`):

### Adopted

- **Exclusive `details[name]` on Accordion (`@umstack/web`, `@umstack/remix`):** Uncontrolled `selectionMode="single"` accordions now assign a shared per-accordion `name` attribute to enabled `<details>` items, delegating exclusive disclosure (including browser Find-in-Page auto-expand) to native HTML while keeping `CollectionState`, `disallowEmptySelection`, and change events intact. Controlled accordions, `multiple` mode, and disabled items omit `name` so controlled rejection and disabled guards cannot be bypassed.
- **Native `:user-invalid` styling (`@umstack/core` CSS):** Extended `:user-invalid` support (already present in `input.css`, `textarea.css`, `select.css`, `number-input.css`, `checkbox.css`, `radio.css`, and `autocomplete.css`) to `switch.css`, `search-input.css`, and `date-picker.css`.
- **Already native in scope:** `<dialog>` + `showModal()` (`DialogController`), Popover API (`popover="auto"`/`"manual"` + `popovertarget` + `showPopover({ source })`), CSS Anchor Positioning (`position-area`, `position-try-fallbacks`, `anchor-name`, `position-anchor`), `field-sizing: content` on `.textarea`, native `<select>`/`<option>`, native `<progress>`, and native `::details-content` transitions.

### Intentionally left alone (documented contract or browser baseline)

- **`dialog` `closedby` attribute:** Not adopted; `closedby` is not yet cross-browser Baseline, and `DialogController` must allow controlled owners to reject close requests (`onRequestClose`) and guard against pointer drags starting inside the dialog.
- **`popover="hint"` for Tooltip:** Kept `popover="manual"`; `popover="hint"` lacks Baseline Safari/Firefox support and does not replace configurable `delay`/`closeDelay` timers or WCAG 1.4.13 hover/focus/Escape rules. Controlled Popover and Dropdown also retain `popover="manual"` + `ControlledDismiss` because `popover="auto"` dismisses before a controlled owner can reject closing.
- **`ElementInternals` / form-associated custom elements:** Not used because `@umstack/web` custom elements render real native `<input>`, `<textarea>`, and `<select>` controls in light DOM, giving full native `FormData`, Constraint Validation, `<label for>`, and `form.reset()` participation without Shadow DOM encapsulation costs.
- **`inert` on disabled form groups:** Native `<dialog>.showModal()` already makes background content inert. Disabled `CheckboxGroup` uses native `<fieldset disabled>` and individual controls use `disabled`; applying `inert` would hide disabled controls from assistive technology instead of exposing their disabled state.
- **`NumberInput` `input type="text" inputmode="decimal"`:** Kept instead of `type="number"` because `type="number"` discards non-numeric drafts, varies by locale for decimal input, and mutates on wheel scroll, breaking the documented text-draft and stepper contract.
- **`Switch` `role="switch"` on `<input type="checkbox">`:** Kept instead of `<input type="checkbox" switch>`, which is Safari-only and non-standard.
- **`ScrollShadow` JS `observeScrollShadow` vs CSS `animation-timeline: scroll()`:** Kept JS scroll/resize observation because CSS scroll-driven animations lack Baseline Safari/Firefox support and adapter contracts assert the `data-scroll` attribute.
- **`content-visibility: auto` on collection rows:** Not adopted for Listbox, Menu, Table or Timeline. Skipped rows stop contributing their width, so a content-sized popup can resize while it scrolls; layout containment does not apply to table rows; and paint containment would clip the Timeline connector. Long Autocomplete lists are already virtualized.

References: [HTML select](https://html.spec.whatwg.org/multipage/form-elements.html#the-select-element), [HTML progress](https://html.spec.whatwg.org/multipage/form-elements.html#the-progress-element), [HTML details name](https://html.spec.whatwg.org/multipage/interactive-elements.html#attr-details-name).

Validated snapshot (committed base `0399709` plus this task): `pnpm build`, `pnpm typecheck` and `pnpm test` passed, with 818 package entry paths and 1,187 tests. Browser test sources were updated but were not run. The shared checkout was concurrently changing dependencies and unrelated components, so its transient full-suite failures are not claimed as verified by this snapshot.
