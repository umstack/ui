# SignaturePad

`SignaturePad` is available in every adapter from the main export and the `/signature-pad` subpath (`UmSignaturePad` in Angular, `um-signature-pad` in Web Components). See the [generated guide](signature-pad/AGENTS.md) for one example per framework.

> **A drawn or typed signature is a picture. It is not a qualified electronic signature** (in Ukraine: КЕП). It does not prove who signed, and it does not protect the document from later changes. Where the law asks for a qualified signature, use a qualified trust service provider. For other uses, keep your own record of who signed, when, and which document, and ask a lawyer what your case needs.

## Two equal ways to sign

- **Draw** on the pad with a mouse, a finger, or a pen.
- **Type a name** in the text field below the pad. The name is written on the pad in a script font.

Both are always visible, both satisfy `required`, and both submit the same kind of value. The last one used is the signature: a stroke replaces a typed name, and typing replaces a drawing. Undo brings the previous one back. Do not hide the text field or call a typed name less valid, because it is the only way to sign for people who use a keyboard, a switch, voice control, or a screen reader.

## Value

A value is one self-contained SVG document or an empty string, sent in a hidden field called `name`.

- The drawing box is always 480 by 160 units, so a signature drawn on a phone looks the same on a desktop.
- The ink is `currentColor`. Inside a page it follows the text color. In an `<img>` or a file it is black.
- `parseSignature(value)` returns `{ kind: 'empty' }`, `{ kind: 'drawn', path }`, `{ kind: 'typed', name }`, or `undefined`. It needs no DOM, so a server can use it to read the typed name and to refuse anything the component did not write. **Check submitted values on the server** before showing them as HTML.
- `signatureToPng(value, { width, color, background })` returns a PNG `Blob` in the browser. By default it is 1440 pixels wide, with black ink on transparent paper.
- Pass a stored value back unchanged. Text the component did not write counts as no signature and is never put into the page. That includes the same SVG after another tool has reformatted it.

A long signature takes several kilobytes. Allow for that in database columns and request limits.

`value` is controlled: each finished stroke, typed letter, undo, or clear calls `onValueChange` (`update:value` and `valueChange` in Vue, `valueChange` in Angular), and the owner supplies the accepted value. Use `defaultValue` for uncontrolled state. Web Components have no controlled mode: read or assign `.value`, and listen for `um-value-change` with `event.detail.value`.

## Drawing

- The pad is SVG, not canvas. It stays sharp on every screen density, and a resize, zoom, or theme change needs no redraw.
- Curves run through the midpoints between pointer positions. The browser's merged pointer positions are used, so fast strokes stay round.
- A finger on the pad draws and does not scroll the page. A disabled or read-only pad scrolls normally.
- A second finger is ignored. A pen replaces the touch of a resting palm. A gesture the browser cancels leaves no mark.
- Undo removes one stroke, one typing session, or one clear. It keeps the last 100 steps until a reset or a new value from the owner.

## Forms and validation

`name`, `required`, `disabled`, `readOnly`, and native reset work as in the other fields. The text field carries the native validation, so the browser moves focus to a control that everyone can use. `errorMessage` marks the field invalid but does not block submission. `validationBehavior="aria"`, or a form with `novalidate`, shows messages without blocking.

## Accessibility

- The field is a named group. The pad is an image whose name says whether it is empty, drawn, or typed with which name.
- The visible label belongs to the text field, so clicking it leads to typing.
- Undo and Clear keep keyboard focus when they run out of work. They use `aria-disabled` then.
- A polite status announces a finished change and stays quiet while someone types.
- Built-in text follows the [language of the page](./localization.md) and is English without a language pack. `labels` replaces single texts (a property in Web Components).

## Limits

- The line has one width. Pen pressure and speed do not change it.
- A typed name uses a script font from the reader's device, so its shape differs between devices. Make a PNG when the look must not change.
- The typed name is limited to 100 characters.
