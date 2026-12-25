# Media viewers (items 555–559)

Date: 2026-12-25

## Decision

Implement the five media-viewer components (`QrCode`, `ImageGallery`, `ImageCompare`, `AudioPlayer`, and `VideoPlayer`) with shared pure algorithms, styling, and DOM controllers in `@umstack/core`, thin framework-native adapters across all seven UI packages (`web`, `react`, `remix`, `vue`, `svelte`, `solid`, `angular`), shared cross-adapter contract suites, playground demos with self-made assets, visual scenes, and a Playwright specification.

## Key choices

1. **Zero new runtime dependencies:** `packages/core/src/qr-encode.ts` implements ISO/IEC 18004 QR Code Model 2 encoding (versions 1–40, UTF-8 byte mode, error correction L/M/Q/H, Reed-Solomon over GF(256), all 8 mask patterns with penalty scoring) in pure TypeScript. Lookup tables are initialized lazily inside functions so importing `@umstack/core` without `QrCode` adds zero bytes to other bundles.
2. **Native HTML controls and lazy loading:**
   - `ImageGallery` renders `<ul role="list">` with lazy-loaded thumbnails (`loading="lazy"`) and defers setting `fullSrc` until the native modal `<dialog>` (backed by `DialogController`) opens.
   - `ImageCompare` builds on a real native `<input type="range">` for the keyboard, screen readers (`aria-valuetext`), and native `<form>` submission and reset. The range takes no pointer events: the stage alone handles the pointer, so one drag has one writer, and a touch that starts by scrolling the page never moves the divider.
   - `AudioPlayer` and `VideoPlayer` wrap real native `<audio preload="metadata">` and `<video playsinline preload="metadata">` elements with native `<select>` controls for playback speed and caption language, plus native `<track kind="captions">` elements and sanitized plain-text WebVTT parsing (`parseVttCues`).
3. **Security and accessibility:** All image, audio, video, poster, and caption URLs pass through `isSafeMediaUrl` (rejecting `javascript:`, `vbscript:`, protocol-relative `//`, and `data:text/html`, also when tabs, line breaks, control characters, or backslashes hide them). WebVTT markup tags are stripped to plain text. `QrCode` keeps dark-on-light scan contrast in dark mode and sets `forced-color-adjust: none` on the SVG under `forced-colors: active`. All controls meet 24px+ desktop and 44px (`2.75rem`) coarse-pointer targets, follow logical CSS direction, and localize every string via `labels`.
4. **Vue boolean prop semantics:** Vue 3 casts omitted optional boolean props to `false`, which would accidentally switch uncontrolled boolean props (`open`, `captionsEnabled`, `loop`, `zoomable`) into controlled `false`. Every Vue media-viewer SFC uses `withDefaults(defineProps<...>(), { ...: undefined })` to preserve uncontrolled ownership.
5. **Self-made local demo assets:** All playground sample images (SVG), WebVTT caption tracks (`demo-en.vtt`, `demo-uk.vtt`), audio (`demo-lecture.wav`, 70 KB), and video (`demo-video.mp4`, 36 KB) were generated locally and checked into `playground/public/media/`.
6. **One base for both players:** `media-player.ts` holds playback, seeking, volume, speed, shortcuts, loading, and errors. The audio and video controllers add only their own parts. The media element is the source of truth: the play button shows what the element does, not what was requested, and a refused play request is shown (`playBlocked`).
7. **First content from the adapter:** `qrCodeView`, `imageGalleryView`, `imageCompareView`, `audioPlayerView`, and `videoPlayerView` describe the first content. React, Vue, Remix, Solid, Svelte, and Angular render it, so server HTML holds the picture, the code, or the native player, which works before JavaScript loads. The controller then takes over the same elements by class name. Web Components build their content in the browser.
8. **Captions are drawn once:** the styled box draws tracks with `vtt` or `cues`; the browser draws tracks with only `src`, and every track in picture in picture or in the full screen of an iPhone. The first language is the default track, then the page language, then the first track.
9. **Quiet announcements:** the playing time is not announced. The position text of a focused slider changes only when the user moves it. A pressed button keeps one name, so there are no `captionsOn` and `speedChanged` labels.
10. **Players on one page are independent.** An application that wants one at a time pauses the others in `onPlayChange`.

## Affected boundaries

- `@umstack/core`: new pure modules (`qr-encode.ts`, `media-time.ts`), shared parts (`media-player.ts`, `media-dom.ts`), controllers (`qr-code.ts`, `image-gallery.ts`, `image-compare.ts`, `audio-player.ts`, `video-player.ts`), CSS stylesheets, and 5 contract suites in `test-support/`.
- `@umstack/{web,react,remix,vue,svelte,solid,angular}`: 5 new subpath exports and root exports per adapter.
- `playground/`, `docs/components/`, `skills/umstack-components/`, `e2e/media-viewers.spec.ts`.

## Verification limits

- Vitest jsdom suites verify DOM structure, keyboard/pointer/form/RTL/controlled/uncontrolled behavior, and URL sanitization across all seven adapters. React, Vue, and Remix tests also render on the server and connect to the same elements. Solid and Svelte were checked once by hand in the same way. Angular server rendering was not run, because the workspace has no `@angular/platform-server`.
- QR matrices are compared with 38 codes made by Apple Core Image, and 100 generated codes were read by two foreign decoders (Apple Vision and Core Image) during review.
- jsdom has no layout, media playback, full screen, or picture in picture. Tests replace those browser functions, so touch, full screen, and screen readers still need a real device.
- Playwright browser specs (`e2e/media-viewers.spec.ts`) and visual scenes (`playground/visual/scenes/{qr-code,image-gallery,image-compare,audio-player,video-player}.tsx`) were authored and typechecked, but browser and visual suites were **not** executed per workspace instructions until owner approval.
