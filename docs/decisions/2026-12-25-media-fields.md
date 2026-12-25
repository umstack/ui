# Media form fields and shared camera/microphone access (items 527-531)

Date: 2026-12-25

## Decision

Implement the `media-fields` group (items 527-531) together with the shared camera and microphone access helper in `@umstack/core` and all seven adapters (`web`, `react`, `vue`, `svelte`, `solid`, `angular`, `remix`):

- **Shared helper (`packages/core/src/media-device.ts`):** `requestMediaStream`, `MediaDeviceSession`, `createMediaDeviceSession`, `stopMediaStream`, `classifyMediaError`, `attachMediaStream`, `isSafeMediaUrl`, and `readBlobAsDataUrl`.
  - Requests camera/microphone access only when triggered by an explicit user action (never on mount).
  - Checks secure context before calling `getUserMedia`, classifies permission refusal (`NotAllowedError`), missing device (`NotFoundError`), busy device (`NotReadableError`), overconstrained, and unsupported browsers.
  - Aborts in-flight permission prompts and immediately stops tracks if a component unmounts or closes while the prompt is still open.
  - Accepts an optional `MediaDeviceProvider` so applications can bridge custom runtimes and tests always run against deterministic fake streams without touching real hardware.
- **527 `ImageCropper` (`image-cropper`):** Crop, zoom, 90° rotation, and horizontal flip before upload. Submits canonical `ImageCropValue` JSON in a native hidden input, supports both pointer drag and RTL-aware keyboard arrow nudging, and exports `cropImageToBlob` for client-side rasterization.
- **528 `CameraCapture` (`camera-capture`):** Live `<video>` preview with front/rear switching, frame capture to data URL, track cleanup on capture/close/reset/disable/unmount, and an always-available `<input type="file" accept="image/*">` fallback without a camera.
- **529 `VoiceRecorder` (`voice-recorder`):** Microphone recording via `MediaRecorder` (or injectable `recorderFactory`), optional `maxDuration` auto-stop, pause/resume, native `<audio controls>` playback, track cleanup on stop/cancel/reset/unmount, and an always-available `<input type="file" accept="audio/*">` fallback without a microphone.
- **530 `BarcodeScanner` (`barcode-scanner`):** Camera scanning via native `BarcodeDetector` (or injectable `detect` callback for custom decoders such as ZXing) and image-file scanning, paired with a native `<input type="text">` that always works for typing, pasting, and hardware barcode scanners without a camera.
- **531 `ImageAnnotator` (`image-annotator`):** Freehand pen strokes (reusing `SignatureStroke`), arrows, highlight boxes, and text notes rendered in a responsive SVG overlay over the picture, with undo/redo/clear, a keyboard-accessible text-note input + removable annotation list, and canonical JSON form submission.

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
