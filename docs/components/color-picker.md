# ColorPicker

`ColorPicker` is available in every adapter from the main export and the `/color-picker` subpath (`UmColorPicker` in Angular, `um-color-picker` in Web Components). See the [generated guide](color-picker/AGENTS.md) for one example per framework.

## Parts

| Part | Element | Why |
| --- | --- | --- |
| Color area, hue, eyedropper | `input type="color"` | The browser supplies the popup, its keyboard and touch behavior, and the system palette. |
| Typed value | `input type="text"` | The native control cannot be empty, invalid, or pasted into. |
| Opacity (`alpha`) | `input type="range"` | The `alpha` attribute of the native control is not available in every browser. |
| Swatches | `button` with `aria-pressed` | The native `list` suggestions differ between browsers and cannot carry a selected state. |
| Submitted value | `input type="hidden"` | The form always receives canonical hex, even while the text says `teal`. |

The popup looks different in each browser and operating system. That is the cost of using the native control.

## Value

A value is lowercase `#rrggbb`, `#rrggbbaa` when the color is transparent, or an empty string. The text field also reads hex without `#`, three- and four-digit hex, `rgb()`, `hsl()`, and CSS color names. Transparent colors need `alpha`; without it they are reported as an error instead of being made opaque.

`value` is controlled: an edit calls `onValueChange` (`update:value` and `valueChange` in Vue, `valueChange` in Angular), and the owner supplies the accepted value. A rejected color is restored when the edit ends. Use `defaultValue` for uncontrolled state. Web Components have no controlled mode: read or assign `.value`, and listen for `um-value-change` with `event.detail.value`.

While someone types, the text is never rewritten. A readable color takes effect at once and becomes canonical hex when the edit ends. An unreadable one stays exactly as typed, with an explanation, and the field submits an empty value until it is corrected. The last accepted color remains visible next to it.

## Forms and validation

`name`, `required`, `disabled`, `readOnly`, and native reset work as in the other fields. An unreadable color blocks native submission. `errorMessage` marks the field invalid but does not block submission, so a server error does not prevent another attempt. `validationBehavior="aria"`, or a form with `novalidate`, shows messages without blocking.

The native color, range, and button controls have no read-only state, so a read-only field disables them. Its text stays focusable and its value is submitted.

## Accessibility

- Every part is reachable with Tab and works from the keyboard. The browser owns the keys inside its popup.
- The native control's name includes the current color, for example "Accent: Choose color, Brand blue, #006fee".
- Give swatches a `label`. It is announced in place of the bare hex value and is the way to name colors in the page's language.
- A polite status announces a finished change. It stays quiet while someone is typing or dragging.
- Built-in text follows the [language of the page](./localization.md) and is English without a language pack. `labels` replaces single texts (a property in Web Components).

## Limits

- Choosing exactly `#808080` in the browser popup while the field is empty does nothing, because the native control starts there and reports no change. Typing it works.
- Values are sRGB. Wide-gamut notations such as `oklch()` and `color()` are reported as unreadable.
