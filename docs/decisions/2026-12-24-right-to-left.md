# Support right-to-left pages and page sections

Date: 2026-12-24

## Decision

1. **The nearest direction decides.** Components follow the closest `dir`, so one page can mix directions. There is no global setting or new prop.
2. **One script helper.** `isRtl(element)` and `inlineArrowStep(key, element)` in `packages/core/src/direction.ts` are the only code that reads the direction. Every horizontal arrow key uses them.
3. **Logical properties first, direction tokens for the rest.** Transforms, gradients, `transform-origin`, and `position-area` use `--um-inline-sign`, `--um-side-start`, `--um-side-end`, `--um-span-start`, and `--um-span-end`, which `theme.css` sets from `dir`. Left-to-right values resolve to the ones used before.
4. **`left` and `right` in placement props mean start and end.** They swap in right-to-left content for Drawer, Toast, Badge, Tooltip, Popover, and pinned table columns. Tooltip and Popover already did this, and a pinned column has to sit at the edge where its row starts. No prop was renamed.
5. **Codes and numbers stay left to right.** This covers InputOTP, Code, Snippet, Kbd, Menu shortcuts, NumberInput values, and numeric dates. Badge, Stat, and AvatarGroup isolate their text with `bdi`, or `99+` and `+12%` would show as `+99` and `12%+`. Date-only fields in locales that write dates right to left (CLDR marks them with U+200F, as in Arabic) follow the page. Fields with a time do not, because the clock would read `30:02`.
6. **A guard keeps it this way.** `pnpm check:direction` fails on a physical left or right rule in `packages/*/src` unless an `rtl: <reason>` comment explains it. CI runs it with the script tests.

## Reasoning and boundaries

- `position-area: block-end span-inline-end` resolves against the containing block. For a top-layer popover that is the page, so a right-to-left section of a left-to-right page opened its lists on the wrong side. The `self-*` keywords fix this only in very recent browsers, so the tokens supply physical keywords instead.
- Tokens inherit through nested `dir` values and survive bundlers that lower `:dir()`. They follow the `dir` attribute, so a page that sets only the CSS `direction` property is not covered.
- Browsers already mirror `‹` and `›` in right-to-left text. Pagination also flipped them with a transform, which turned them back the wrong way.
- The Tabs cursor keeps `left = offsetLeft`, which is right in both directions. If a page changes `dir` while running and the tab sizes stay the same, the cursor moves only at the next selection.
- Radio groups and Slider use native inputs, so the browser handles their arrow keys.
- Menu, Dropdown, and Listbox move vertically, and the library has no submenus.

## Audit

Every component was checked in the stylesheet, in Web Components, and in the six framework adapters.

| Components | Result |
| --- | --- |
| Tabs, TabList, Tab, TabPanel | Arrow keys follow the direction in React and Solid (Web and Remix already did). Vertical border and underline moved to logical sides. |
| ScrollShadow | Edge detection fixed in React, Solid, Vue, Svelte, and Angular; one mask rule for both directions. |
| Pagination | Double-flipped chevrons fixed; summary isolated from page direction. Arrow keys were correct. |
| Calendar, DatePicker | Keys and chevrons were correct; the popover opens on the right side. |
| DateInput | Numeric dates stay left to right and align with the field start. |
| InputOTP, NumberInput, Code, Snippet, Kbd | Content stays left to right. |
| Autocomplete, MultiAutocomplete, Select, Dropdown, Popover | The list or panel follows the nearest direction. Autocomplete chip keys were correct. |
| Tooltip | Placement, entry motion, and arrow centering fixed. |
| Drawer, Toast, ToastRegion, Toaster, Badge | Side, slide direction, and offsets mirror. Phone safe areas stay physical. Badge text is isolated. |
| Table and its parts | Pinned columns mirror. |
| Switch | The thumb travels the other way. |
| Slider, Progress, Upload | Fill and gradients start on the reading side; values and file names keep their own order. Slider keys are native. |
| Stepper, StepperItem | Connector side and gradient mirror. Arrow keys were correct. |
| Accordion, Breadcrumbs, Link, SidebarNav, SidebarNavGroup | Chevrons and the external-link icon mirror. |
| Alert, Avatar, AvatarGroup, Image, Skeleton, Stat | Motion, overlap, shimmer, and the neutral trend arrow mirror. Counts and trend values are isolated. |
| Navbar and its parts, FloatingAction | Logical edges; FloatingAction uses the correct phone safe area. |
| Menu, MenuItem, MenuSection, MenuDivider | Shortcuts such as `⌘N` stay left to right. |
| Listbox, its items and sections, Checkbox, Ripple | Correct already. Check marks are not mirrored, and a ripple starts at the pointer. |
| AlertDialog, Modal, AspectRatio, Banner, Button, ButtonGroup, Card, CheckboxGroup, Chip, Container, CopyButton, Divider, EmptyState, Form, Grid, Input, KeyValue, NavLink, ProgressCircle, Radio, RadioGroup, SearchInput, Spacer, Spinner, Stack, Textarea, Timeline, ToggleButton, ToggleButtonGroup, User | Correct already: logical or symmetric styles, and no direction-dependent script. |

## Components added on the same day

These were written on other branches and checked when the branches were merged.

| Component | Result |
| --- | --- |
| Charts | The plot is always left to right (`dir="ltr"`), so the arrow keys match the drawing. Negative values in the legend and data table are isolated from page direction. |
| Tree view | Left and Right swap through `inlineArrowStep()`; indentation is logical; the arrow mirrors. |
| Carousel | Arrow keys, scrolling, mouse dragging, and the button icons mirror. |
| Tree select | The popup opens from the start side of the nearest direction; keys and indentation come from Tree view; check marks are not mirrored. |
| Colour picker | The typed value stays left to right and starts next to the color well; the opacity slider follows Slider. |
| Command palette | Correct already: logical styles, and shortcut hints use Kbd. |

## Verification

- `packages/core/test-support/direction-contract.ts` runs in all seven packages. Before the change it failed in every one of them.
- `direction.test.ts`, `direction-css.test.ts`, and `scripts/tests/check-direction.test.mjs` cover the helper, the tokens, and the guard.
- jsdom does not lay out pages. **No browser has confirmed positions, animations, popover placement, or glyph mirroring.** The pagination check in `e2e/framework-pagination.spec.ts` expected the old flip and was updated without being run.
