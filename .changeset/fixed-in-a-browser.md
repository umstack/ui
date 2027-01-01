---
"@umstack/core": patch
"@umstack/web": patch
"@umstack/react": patch
"@umstack/vue": patch
"@umstack/svelte": patch
"@umstack/solid": patch
"@umstack/remix": patch
"@umstack/angular": patch
---

Fix faults that only a real browser shows:

- **Form reset:** a click on a Reset button brings Select, Slider, Switch, Checkbox, InputOTP and other fields back to their first value. Before, a Select could end up empty.
- **SettingsList:** a click on the switch changes the setting.
- **Card:** keeps its width inside a flex row. It no longer is a CSS size container, so a container query inside a Card now measures the nearest container that your app defines.
- **FilterBuilder (Web):** shows a `defaultValue` that is set while the element is on the page.
- **Breadcrumbs (Web):** screen readers announce a correct list.
- **StickySection:** a field that gets the focus is no longer hidden behind a footer with padding.
- **Carousel, ImageGallery with `columns`, RepeatRule, RelativeTime:** no sideways scroll on a phone.
- **Autocomplete and charts:** the small buttons have a press area of at least 24 pixels.
- **SeatMap, ImageGallery and FormWizard:** the spoken name of a control contains its visible text.
- **Breadcrumbs:** `aria-label` names the navigation in every framework. Remix, Svelte and Angular ignored it, and Solid put it on the list.
