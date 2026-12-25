# SvelteKit 3

Example: [examples/sveltekit/](../../examples/sveltekit/). It is type-checked, built and served with SvelteKit 3.7 and Svelte 5.63 by `pnpm build:examples sveltekit`.

## Setup

```sh
npm install @umstack/svelte @umstack/core
```

Import the styles once, in [src/routes/+layout.svelte](../../examples/sveltekit/src/routes/+layout.svelte):

```svelte
<script lang="ts">
  import '@umstack/core/css'
</script>
```

Then import components from their subpath, for example `@umstack/svelte/input`.

## A form that also works without JavaScript

1. The action in [+page.server.ts](../../examples/sveltekit/src/routes/+page.server.ts) checks every value and returns `fail(400, { values, errors })`. A `Select` limits what a person can choose, not what a request can hold, so the action checks the list too.
2. [+page.svelte](../../examples/sveltekit/src/routes/+page.svelte) reads the answer from the `form` prop and passes it to the fields: `value={form?.values?.fullName ?? ''}` and `errorMessage={form?.errors?.fullName}`.
3. `<form method="POST" {@attach enhance()}>` sends the form without a page load when JavaScript runs.

Do not call `event.preventDefault()` in your own `onsubmit`: the action then never gets the data.

`Checkbox` has no error text. Show its error in an `Alert`.

## New in SvelteKit 3

- The adapter goes into `sveltekit({ adapter: adapter() })` in [vite.config.ts](../../examples/sveltekit/vite.config.ts). There is no `svelte.config.js`.
- `tsconfig.json` extends `$app/tsconfig`.
- `#lib/tracks.ts` replaces `$lib/tracks`. Add `"imports": { "#lib/*": "./src/lib/*" }` to `package.json`.

The example uses `@sveltejs/adapter-node`, so it starts with `node build`. Behind a proxy, or without HTTPS, set `ORIGIN` to the public address. Otherwise SvelteKit refuses the form post.
