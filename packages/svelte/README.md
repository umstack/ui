# @umstack/svelte

Svelte 5 component adapter for the umstack design system.

## Installation

```sh
pnpm add @umstack/core @umstack/svelte svelte
```

## Usage

Load `@umstack/core/css` in your application entry and import components from `@umstack/svelte` or per-component subpaths:

```svelte
<script lang="ts">
  import '@umstack/core/css'
  import { Button } from '@umstack/svelte/button'
</script>

<Button color="primary">Save changes</Button>
```

## License

MIT
