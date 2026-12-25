# @umstack/core

Shared utilities, TypeScript types, behavior helpers, and CSS stylesheets for the umstack component system.

## Installation

```sh
pnpm add @umstack/core
```

## Usage

Import the full stylesheet or individual component stylesheets:

```ts
import '@umstack/core/css'
// or selectively:
import '@umstack/core/css/theme'
import '@umstack/core/css/button'
```

Import shared behavior utilities and types:

```ts
import { debounce } from '@umstack/core'
import type { ButtonVariant, SemanticColor, Size } from '@umstack/core/types'
```

## License

MIT

The phone number table is derived from Google's libphonenumber, Copyright The Libphonenumber
Authors, licensed under the [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0).
