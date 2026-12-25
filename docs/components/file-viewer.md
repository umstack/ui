# FileViewer

`FileViewer` is available in every adapter from the main export and the `/file-viewer` subpath (`UmFileViewer` in Angular, `um-file-viewer` in Web Components). See the [generated guide](file-viewer/AGENTS.md) for one example per framework.

## Files

`files` takes URLs, `File` or `Blob` objects, and `{ src, name?, type?, alt?, encoding? }`. In Web Components, `files` is a property or a JSON attribute, and `src`, `name`, `type`, `alt`, and `encoding` describe a single file.

The list may be rebuilt on every render. A file loads again only when its `src`, `name`, `type`, or `encoding` changes, so keep the same `File` object instead of creating a new one.

| Kind | Shown with | Notes |
| --- | --- | --- |
| PDF | The browser's own viewer in an `iframe` | The content must contain a PDF header. |
| Image | `img` | Zoom from 100% (fits the area) to 800%, rotate, scroll or drag to move. |
| Text and markup | `pre` | HTML, XML, and code show their source. The first `maxTextSize` bytes (1 MiB) are shown. |
| Anything else | A message and the download | |

The type comes from `type`, then the `File`, then the extension. When a URL has no known extension, or one for text, the server's `Content-Type` decides.

## Position

`index` is controlled: a move calls `onIndexChange` (`update:index` and `indexChange` in Vue, `indexChange` in Angular), and the owner supplies the accepted index. Use `defaultIndex` for uncontrolled state. Web Components have no controlled mode: read or assign `.index`, and listen for `um-index-change` with `event.detail.index`.

## Requests

- Images from `http(s)` URLs load directly in `img`, so another origin needs no permission.
- Every other URL is requested with `fetch`. Another origin must allow it with CORS.
- `fetchFile(url, { signal })` replaces `fetch`, for example to add an authorization header. It then requests images too.
- `onFileError` (`fileError` in Vue and Angular, `um-file-error` in Web Components) reports `{ index, reason, status? }`. The reason is `blocked`, `network`, `http`, `damaged`, or `renderer`.

A download of a file that is already in memory is a plain link. Otherwise the viewer requests the file first and shows that it is working. If that fails, the next press opens the URL in a new tab.

## Safety

File content, names, and types are treated as untrusted.

- Markup is never rendered. It is text content.
- SVG appears only through `img`, where browsers run no scripts and load nothing external. SVG from memory uses a `data:` URL, which has no access to the page even in a new tab.
- Object URLs always get a type chosen by the viewer, never the file's own: `application/pdf`, a known image type, or `application/octet-stream` for the download. They are released when the file changes or the viewer is removed.
- Only `http`, `https`, `blob`, `data`, and relative URLs are accepted.

A page with a Content Security Policy needs `frame-src blob:` for PDF and `img-src blob: data:` for images from memory.

A direct link to a file on your own server follows that server's headers. Serve uploaded HTML and SVG with `Content-Disposition: attachment` or from another origin.

## Plugging in a PDF engine or another format

```ts
const pdfEngine: FileViewerRenderer = {
  matches: file => file.kind === 'pdf',
  async render(container, { blob, signal }) {
    const { openPdf } = await import('./my-pdf-engine')
    const view = await openPdf(container, await blob.arrayBuffer(), { signal })
    return () => view.destroy()
  },
}
```

The first renderer that matches wins over the built-in display. The viewer keeps its loading state until the promise settles and shows its error state when it rejects. Whatever the renderer draws is its own responsibility, including keyboard access and escaping.

## Accessibility

- Buttons are native and stay in the Tab order. At either end they use `aria-disabled`, so focus is not lost.
- The image and text area takes focus and scrolls with the arrow keys. `+`, `-`, and `0` zoom an image while it has focus.
- A polite status announces a move, zoom, rotation, download, or failure. It stays silent for the first successful load.
- Browser page zoom by pinching is left alone. A trackpad pinch over an image zooms the image.
- Built-in text and file sizes follow the [language of the page](./localization.md). `labels` replaces single texts, including `size` for file sizes.

## Limits

- Some mobile browsers have no PDF viewer. Those that report it get a message and the download. Others may show only the first page. Plug in an engine when PDF matters on phones.
- HEIC and TIFF images depend on the browser; the others say that the type cannot be shown.
- Zoom is relative to the fitted size, not to the image's pixels.
