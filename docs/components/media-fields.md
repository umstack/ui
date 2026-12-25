# Media fields

`ImageCropper`, `CameraCapture`, `VoiceRecorder`, `BarcodeScanner` and `ImageAnnotator` are form fields.
All seven adapters share their state and browser code in `@umstack/core`.

## What the form receives

| Field | Form part | No part is added |
| --- | --- | --- |
| `ImageCropper` | The cropped picture as a file | Nothing was chosen, or a stored picture (`src`) was not changed |
| `CameraCapture` | The photo as a file | No new photo |
| `VoiceRecorder` | The recording as a file | No new recording |
| `ImageAnnotator` | The picture with its marks as one file | A stored picture (`src`) has no marks |
| `BarcodeScanner` | The code as text | – |

- The files are added while the browser collects the form, for a submit and for `new FormData(form)`. Send
  the form as `multipart/form-data`.
- An **empty file** means that the person removed a stored picture, photo or recording (`src`).
- A disabled field, or a field in a disabled fieldset, adds nothing. A read-only field adds its value.
- Until a file is ready, the field stops the form and says why.
- `value` and `defaultValue` hold a `File` for the camera and the recorder, an `ImageCropValue` for the
  cropper, and an `ImageAnnotationDocument` for the annotator. `null` means there is nothing new. In Web
  Components they are properties. The cropper and the annotator also read stored JSON from `default-value`.
- To upload without a form, use `cropImageToFile` and `annotationsToFile`. They return
  `{ ok: true, file }`, or `{ ok: false, reason }` with `blocked` or `load`.

## Camera and microphone

- The browser is asked only after a press. Nothing happens when the field appears.
- Every track stops after the photo or the recording, on close, upload, reset, `disabled`, `readOnly`,
  an error, leaving the page and unmount. A permission that arrives after that is dropped at once.
- A hidden page also stops the camera of `CameraCapture` and `BarcodeScanner`. A voice recording goes on in
  a hidden tab, because people often read another page while they talk. The browser shows its own recording
  sign on the tab, and the field shows "Recording…" with the running time.
- Access needs HTTPS or `localhost`. Every field works without a device: upload a file, or type the code.

## Photos

- A **chosen file is sent unchanged** when `maxDimension` is not set. It keeps its hidden data, such as the
  place and time where it was taken and the direction of the picture.
- With `maxDimension` a chosen photo is drawn again: upright, not larger than the limit, and without any
  hidden data. A photo taken with the camera of the field, a crop and a marked picture never have hidden data.
- `maxSize` is the largest accepted file in bytes. Check the size and the type on the server too.
- A drawn picture has at most about 16.7 million pixels, because iOS browsers cannot draw larger ones. Larger
  pictures are made smaller.
- Some browsers cannot show every picture type, for example HEIC. `CameraCapture` then keeps the file and
  shows its name. The other fields refuse it, because they have to draw it.

## Crop and marks

- The crop is measured in whole pixels of the picture, and the size of the result is shown. `aspectRatio` is
  the shape of the result in pixels and stays the same after a rotation.
- Keyboard: the arrow keys move the crop frame, with Shift in larger steps, and sliders change its size.
  In `ImageAnnotator` "Add shape" and "Add note" add a mark without a pointer, the arrow keys move the chosen
  mark in the list, and Shift with the arrow keys changes its size.
- The drawing has a text alternative that names every mark. Undo and redo cover every change, also a new picture.
- A picture from **another site** can be cropped or marked only when that site sends
  `Access-Control-Allow-Origin`. Otherwise the field explains it and does not send a wrong picture.

## Voice notes

The type depends on the browser: Chrome and Firefox usually write WebM, and Safari writes MP4. `mimeType` is
a wish and is ignored where the browser cannot write it. The file name and type always describe what was really
written, so accept both on the server. There is no time limit without `maxDuration`.

## Barcode scanner

Typing, pasting and hardware scanners that act as a keyboard always work. Scanning with a camera or from a
picture needs a decoder. The `BarcodeDetector` of the browser is experimental and missing in many browsers
(checked on 2026-12-25):

| Browser | Scans without your own decoder |
| --- | --- |
| Chrome on Android | Yes, with Google Play services |
| Chrome on macOS and ChromeOS | Yes |
| Edge on macOS | Yes |
| Chrome and Edge on Windows, Chrome on Linux | No |
| Safari on macOS, iPhone and iPad | No, only behind a developer setting |
| Firefox | No |

Sources: [MDN](https://developer.mozilla.org/en-US/docs/Web/API/BarcodeDetector),
[its compatibility data](https://github.com/mdn/browser-compat-data/blob/main/api/BarcodeDetector.json) and
[Chrome](https://developer.chrome.com/docs/capabilities/shape-detection).

Where there is no decoder, the scan buttons are hidden and the field says that the code has to be typed.
To scan everywhere, pass `detect`. This module uses [`zxing-wasm`](https://github.com/Sec-ant/zxing-wasm),
which is not a part of umstack. It loads about 1 MB from a CDN unless you host the file yourself:

```ts
// read-codes.ts
import { readBarcodes } from 'zxing-wasm/reader'
import type { BarcodeDetectorFn } from '@umstack/core'

function videoFrame(video: HTMLVideoElement): ImageData {
  const canvas = new OffscreenCanvas(video.videoWidth, video.videoHeight)
  const context = canvas.getContext('2d')!
  context.drawImage(video, 0, 0)
  return context.getImageData(0, 0, canvas.width, canvas.height)
}

export const readCodes: BarcodeDetectorFn = async source => {
  const found = await readBarcodes(source instanceof Blob ? source : videoFrame(source), { formats: ['QRCode', 'EAN13'] })
  return found.map(code => ({ rawValue: code.text, format: code.format }))
}
```

`detect` gets the `<video>` of the camera or the chosen file. An empty list or an error means that there is no
code yet, and the field looks again. `formats` applies only to the decoder of the browser.

A scanned code is **untrusted text**. The field only writes it into the text input. It never opens an address and
never inserts HTML. Check the code before your application opens, looks up or stores it.
