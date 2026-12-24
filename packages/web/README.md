# @umstack/web

Custom Elements (`um-*`) for the umstack component system, usable with vanilla HTML and JavaScript.

## Installation

```sh
pnpm add @umstack/core @umstack/web
```

## Usage

Register all custom elements and load the shared stylesheet in a browser entry:

```ts
import '@umstack/web'
```

```html
<um-button color="primary" type="button">Save changes</um-button>
```

Or import individual element classes from component subpaths (for example `@umstack/web/button`) for selective registration.

## License

MIT
