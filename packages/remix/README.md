# @umstack/remix

Remix 3 component adapter for the umstack design system, built on `@remix-run/component`.

## Installation

```sh
pnpm add @umstack/core @umstack/remix @remix-run/component
```

## Usage

Load `@umstack/core/css` in your application entry, configure `jsxImportSource` for `@remix-run/component`, and import components from `@umstack/remix` or per-component subpaths:

```tsx
import '@umstack/core/css'
import { Button } from '@umstack/remix/button'
```

## License

MIT
