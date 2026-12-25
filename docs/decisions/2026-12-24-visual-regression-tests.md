# Visual regression tests for components

Date: 2026-12-24

## Decision

`pnpm test:visual` draws every styled component and compares it with committed images, using Playwright's own screenshot comparison. There is no paid service. The guide is [visual tests](../visual-tests.md).

1. **Scenes:** one file per component in `playground/visual/scenes/`, showing its main variants, colors, sizes and states at once, with extra files for states such as focused or open. A scene holds the same content for React and Web Components, and for Angular where CSS depends on parent and child order.
2. **One shared image:** every renderer is compared with the image React wrote. A renderer that already looks different is listed in the scene's `own` field and gets its own image.
3. **One platform:** images are made and compared only in the pinned Playwright Linux arm64 container. A Mac uses Apple `container`; CI and other systems use Docker.
4. **Opt-in locally, separate in CI:** `pnpm test:e2e` and `pnpm test` do not run it. CI has its own `visual regression` job on pull requests and `main`.
5. **Size limit:** the suite fails above 5 MB of images.

## Reasoning and boundaries

- **Why a container:** macOS and Linux draw text and shadows differently, so images made directly on a Mac would never match CI. Arm64 is the native platform of the Macs used here, and GitHub offers arm64 Linux runners.
- **Why shared images:** separate images for every renderer took 4.7 MB. Sharing them is smaller and also catches an adapter that drifts from the others. An `own` entry is visible in the scene, so a known difference is not hidden.
- **Why the preflight reset is loaded:** without the optional `@umstack/core/css/preflight`, native borders, fonts and box sizes hide the library's own styles. Components without the reset are therefore not covered.
- **Why no server:** the test answers page requests from the built files, so it needs no port and cannot collide with another session.
- **Why the comparison is strict:** `threshold: 0.02` and no allowed changed pixels. The container draws the same pixels each time, so a looser setting would only hide small color changes.
- **Autocomplete opens by keyboard in the scenes:** a mouse click can close the list again; see the defects below.
- **Not a publish gate:** the publish workflow does not run this job.
- **Not covered:** Vue, Svelte, Solid, Remix, other browsers, right-to-left layout, forced colors, touch sizes and animation in motion.

## Defects seen in the images

Every image was opened before it was committed. The images record these defects as they are now; none was fixed here.

Broken or unreadable:

- Angular `BreadcrumbItem` shows no link text. Two default `<ng-content />` slots sit in the `@if` and `@else` branches, and only the last one receives content (`packages/angular/src/breadcrumbs.component.ts`).
- `um-autocomplete`, and `MultiAutocomplete` in React and Web, close their list again when the field is clicked with a mouse. It opens on focus, before the mouse button is released, and the native `popover="auto"` then treats the release as a click outside (`packages/core/src/autocomplete-controller.ts`).
- `um-search-input` ignores `default-value` when other attributes are present. The first attribute callback builds the field before `connectedCallback` reads the default (`packages/web/src/elements/um-search-input.ts`).
- The dismiss button of `Alert` has an invisible icon: its SVG measures 0 by 0 pixels (`packages/core/src/css/alert.css`).
- `Snippet` with `flat`, the default variant, uses the text color meant for a solid background: white on pale blue, purple and pink in light, and black on dark green and brown in dark (`packages/core/src/css/snippet.css`). `Badge` `flat` has the same problem in light.
- `Alert` with the `default` color has very faint text in both themes.
- `Spinner` draws its visible label on top of the spinner; `.spinner-label` has no styles.
- `Skeleton` leaves its content visible while loading.
- `DateInput` with a time cuts off the time when the field is 296 pixels wide.

Wrong details:

- The `Slider` thumb hangs below its track with a mouse. The centering margin exists only for touch (`packages/core/src/css/slider.css`).
- Underlined `Tabs` lose the colored line under the selected tab: it sits 2 pixels below a list that clips its overflow.
- `Tooltip` overlaps the bottom of its button, because the inline trigger is shorter than the button inside it.
- Striped `Progress` shows no stripes, because they are drawn over the same solid color.
- An indeterminate `Checkbox` shows a check mark, the same as a checked one.
- A focused `Input` has two focus rings, one inside the other.
- The chevron in `um-autocomplete` and multiple-choice autocomplete sits off center.
- Highlighted rows in `Autocomplete` and `Dropdown`, and the line above a `Modal` footer, stop short of the right edge where space is reserved for a scrollbar.
- `disabled` on one `BreadcrumbItem` changes nothing visible in React or Web.
- A vertical `ToggleButtonGroup` leaves its buttons at different widths.

Adapters that differ:

- Web and Angular have no dividers in `Accordion`, `Card` and `Table`, and no joined corners in `ToggleButtonGroup`, because the CSS expects direct children.
- Angular `AvatarGroup` ignores `max` and does not overlap avatars; Angular bordered `ButtonGroup` has doubled borders.
- `um-tabs` ignores `full-width`. If a web font arrives after the first render, its selected background keeps the old width.
- React `Autocomplete` shows the item value, Web shows its label. React `DatePicker` shows an ISO date, Web shows separate parts.
- Defaults differ: `Slider` color, `Alert` variant, `Textarea` label placement. `um-textarea` help text is larger, and `AlertDialog` widths differ.

## Verification

- `pnpm test:visual` twice in a row without changes: 315 passed and 3 skipped each time (the 3 baseline checks run once, in the light theme). About 35 seconds of testing after the build.
- Rounding chips by 0.75rem instead of fully, a difference of about 2 pixels at each corner, failed all four chip tests. The style was restored.
- 214 images, 3.7 MB. Each was opened and looked at.
- `node --test scripts/tests/*.test.mjs`, `pnpm docs:components --check`, `pnpm peers check`, `pnpm build`, and the playground typecheck and tests passed.
- Not run: the new CI job on GitHub, because nothing was pushed. Its arm64 runner is expected to draw the same pixels as Apple `container`, but that is unproven until the first run. The existing E2E suite was not run either.
