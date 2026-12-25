# Media viewers (items 555–559)

Date: 2026-12-25

## Decision

Implement the five media-viewer components (`QrCode`, `ImageGallery`, `ImageCompare`, `AudioPlayer`, and `VideoPlayer`) with shared pure algorithms, styling, and DOM controllers in `@umstack/core`, thin framework-native adapters across all seven UI packages (`web`, `react`, `remix`, `vue`, `svelte`, `solid`, `angular`), shared cross-adapter contract suites, playground demos with self-made assets, visual scenes, and a Playwright specification.

## Key choices

1. **Zero new runtime dependencies:** `packages/core/src/qr-encode.ts` implements ISO/IEC 18004 QR Code Model 2 encoding (versions 1–40, UTF-8 byte mode, error correction L/M/Q/H, Reed-Solomon over GF(256), all 8 mask patterns with penalty scoring) in pure TypeScript. Lookup tables are initialized lazily inside functions so importing `@umstack/core` without `QrCode` adds zero bytes to other bundles.
2. **Native HTML controls and lazy loading:**
   - `ImageGallery` renders `<ul role="list">` with lazy-loaded thumbnails (`loading="lazy"`) and defers setting `fullSrc` until the native modal `<dialog>` (backed by `DialogController`) opens.
   - `ImageCompare` builds on a real native `<input type="range">` overlaid on the stage so keyboard navigation, RTL direction, screen-reader `aria-valuetext`, and native `<form>` submission and reset work out of the box alongside pointer dragging.
   - `AudioPlayer` and `VideoPlayer` wrap real native `<audio preload="metadata">` and `<video playsinline preload="metadata">` elements with native `<select>` controls for playback speed and caption language, plus native `<track kind="captions">` elements and sanitized plain-text WebVTT parsing (`parseVttCues`).
3. **Security and accessibility:** All image, audio, video, poster, and caption URLs pass through `isSafeMediaUrl` (rejecting `javascript:`, `vbscript:`, protocol-relative `//`, and `data:text/html`). WebVTT markup tags are stripped to plain text. `QrCode` keeps dark-on-light scan contrast in dark mode and sets `forced-color-adjust: none` on the SVG under `forced-colors: active`. All controls meet 24px+ desktop and 44px (`2.75rem`) coarse-pointer targets, follow logical CSS direction, and localize every string via `labels`.
4. **Vue boolean prop semantics:** Vue 3 casts omitted optional boolean props to `false`, which would accidentally switch uncontrolled boolean props (`open`, `captionsEnabled`, `loop`, `zoomable`) into controlled `false`. Every Vue media-viewer SFC uses `withDefaults(defineProps<...>(), { ...: undefined })` to preserve uncontrolled ownership.
5. **Self-made local demo assets:** All playground sample images (SVG), WebVTT caption tracks (`demo-en.vtt`, `demo-uk.vtt`), audio (`demo-lecture.wav`, 70 KB), and video (`demo-video.mp4`, 36 KB) were generated locally and checked into `playground/public/media/`.

## Affected boundaries

- `@umstack/core`: new pure modules (`qr-encode.ts`, `media-time.ts`), controllers (`qr-code.ts`, `image-gallery.ts`, `image-compare.ts`, `audio-player.ts`, `video-player.ts`), CSS stylesheets, and 5 contract suites in `test-support/`.
- `@umstack/{web,react,remix,vue,svelte,solid,angular}`: 5 new subpath exports and root exports per adapter.
- `playground/`, `docs/components/`, `skills/umstack-components/`, `e2e/media-viewers.spec.ts`.

## Verification limits

- Vitest jsdom suites verify DOM structure, keyboard/pointer/form/RTL/controlled/uncontrolled behavior, URL sanitization, and React SSR hydration across all seven adapters.
- Playwright browser specs (`e2e/media-viewers.spec.ts`) and visual scenes (`playground/visual/scenes/{qr-code,image-gallery,image-compare,audio-player,video-player}.tsx`) were authored and typechecked, but browser and visual suites were **not** executed per workspace instructions until owner approval.
