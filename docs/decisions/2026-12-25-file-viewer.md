# Show files with the browser's own viewers

The owner asked for a file viewer for PDF, images, and text (item 343), preferring
the browser's PDF viewer over a shipped engine, with a place to plug one in.

## Decision

`FileViewer` ships in Web Components and all six framework adapters, with no new
dependency.

- `packages/core/src/file-viewer.ts` holds `FileViewerController`: the current file,
  type detection, loading, stage content, zoom, rotation, and downloads.
- Adapters render `controller.view` (header, buttons, messages, announcements) and
  leave one empty stage element that the controller fills.
- `packages/core/test-support/file-viewer-contract.ts` runs against all seven adapters.

The user-facing contract is in [file-viewer.md](../components/file-viewer.md).

## Reasoning and boundaries

- **Core fills the stage.** Its content follows asynchronous loads and owns object URLs,
  which must be released together. It also avoids a different URL sanitizer in each
  framework, such as Angular's for `iframe` addresses.
- **URLs are requested, not framed.** An `iframe` that points at a remote address reports
  no errors and would render HTML if the server returned a page instead of a PDF. A
  sandboxed frame would prevent scripts but also blocks the PDF viewer in Chromium. So
  the bytes are read, checked for a PDF header, and framed as `application/pdf`. The cost
  is that other origins need CORS. Images load directly, because `img` runs nothing.
- **Object URLs never use the file's type.** An object URL shares the page's origin, so
  one with an HTML or SVG type would run scripts when opened in a new tab.
- **SVG is an image, HTML is text.** Browsers disable scripts and external loads for SVG
  in `img`, so a drawing stays useful.
- **Moving an image is native scrolling.** Keyboard, touch, and wheel work without extra
  code. Only mouse dragging is added.
- **`renderers` is general.** A PDF engine is one use; spreadsheets or media fit the same
  shape. Nothing loads unless the application supplies it.
- **`onFileError`, not `onError`,** because `onError` already means the DOM event.
- **The tools are a plain group,** not an ARIA toolbar. The
  [toolbar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/) would need arrow-key
  handling to save a few Tab presses. No APG pattern covers a file viewer.

Not included: text search, printing, thumbnails, audio and video, wrapping around at the
end of the list, and pinch zoom on touch screens.

## Verification

Core unit tests cover type detection, layout, encodings, cancellation, and failures. The
shared contract covers markup safety, object URL types and release, moves, focus, retry,
downloads, plugged-in renderers, and translation in jsdom. Web skips the controlled-owner
case because it has no controlled mode.

No browser was run. The browser PDF viewer, scrolling, dragging, zoom position, right-to-left
layout, dark theme, forced colors, and screen-reader output are unverified.

The screenshot scene `playground/visual/scenes/file-viewer.tsx` has no committed image yet. The
visual suite fails until someone runs `pnpm test:visual --update -g file-viewer` and reviews it.
