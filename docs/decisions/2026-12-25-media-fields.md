# Media form fields and shared camera/microphone access (items 527-531)

Date: 2026-12-25

## Decision

Implement the `media-fields` group (items 527-531) together with the shared camera and microphone access helper in `@umstack/core` and all seven adapters (`web`, `react`, `vue`, `svelte`, `solid`, `angular`, `remix`):

- **Shared helper (`packages/core/src/media-device.ts`):** `requestMediaStream`, `MediaDeviceSession`, `createMediaDeviceSession`, `stopMediaStream`, `classifyMediaError`, `attachMediaStream`, and `isSafeMediaUrl`. A device is requested only after a press, and one session owns at most one stream. `MediaDeviceProvider` replaces the browser in tests.
- **Submitted value:** a real `File`, added in the form's `formdata` event. The first version put data URLs and JSON into hidden inputs; that made forms a third larger, wrote megabytes on every pointer move, and sent no usable picture for a crop. `null` means nothing new, and an empty file means that a stored one was removed.
- **527 `ImageCropper`:** the frame is measured on the picture and in whole pixels, so the saved part is the part on screen. Zoom was replaced by the size of the frame, because zoom changed neither the result nor its pixels.
- **528 `CameraCapture`:** a chosen photo is kept unchanged unless `maxDimension` is set. No `capture` attribute, because it hides the photo library on phones.
- **529 `VoiceRecorder`:** no default time limit. A hidden tab does not end a recording; leaving the page does.
- **530 `BarcodeScanner`:** without a decoder the scan buttons are hidden and the field says so. umstack ships no decoder of its own: a WebAssembly one weighs about 1 MB, so the application chooses it through `detect`.
- **531 `ImageAnnotator`:** the form gets one picture with its marks. The marks stay editable in `value`. A picture that forbids copies stops the form with an explanation instead of losing the marks.

The contract for people who use the fields is in [media-fields.md](../components/media-fields.md).

## Affected boundaries

- `@umstack/core`: new controllers, state machines, URL sanitizers, and five standalone `@layer components` stylesheets using existing `--um-*` tokens and logical CSS properties.
- All seven UI adapters (`@umstack/web`, `@umstack/react`, `@umstack/vue`, `@umstack/svelte`, `@umstack/solid`, `@umstack/angular`, `@umstack/remix`): thin native-HTML wrappers with dedicated subpath exports and shared contract suites in `packages/core/test-support/`.
- `playground/`: registry entries, English/Ukrainian translations, live Web + Remix + React + Vue + Svelte + Solid + Angular demos in `media-fields-previews.ts` and `*-catalog-examples`, and visual scenes in `playground/visual/scenes/`.
- `docs/components/` and `skills/umstack-components/SKILL.md`: generated guides and consumer guidance.
- `e2e/media-fields.spec.ts`: Playwright interaction and layout spec.

## Verification limits

- All unit, cross-adapter contract, SSR, typecheck, build, lint, unused-export, direction, and MCP catalog checks ran in Node/jsdom with fake streams and fake timers.
- Playwright browser specs (`e2e/media-fields.spec.ts`) and visual regression scenes (`playground/visual/scenes/*`) were written but **not run**, as browser/visual execution has not yet been requested by the owner.
- `scripts/bench/bundle-sizes.json` is intentionally uncommitted so the integration pass records all group bundle sizes together.
