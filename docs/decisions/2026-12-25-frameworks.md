# Framework guides and examples (items 708-717)

Date: 2026-12-25

## Decisions

1. **An example counts as proven only when its real framework builds it.** `pnpm build:examples` installs the packed local packages and the framework from npm in a temporary folder, runs the production build, starts the server and checks the answers. The first version of the examples passed a check that compiled fragments with the Vite of this repository and used invented Nuxt and Angular types. Five of the seven examples did not work with their real framework.
2. **The real build is a separate command, not part of `pnpm test` or CI.** It needs the network and takes minutes. `pnpm check:examples` stays as a quick source check, and its output says that it builds nothing.
3. **Published packages get no new runtime dependency.** The examples keep their frameworks in their own manifests.
   - `@umstack/vue/nuxt` uses Nuxt's hooks directly, without `@nuxt/kit`. A build step lists the components, so new ones are included without registration.
   - The Angular schematic has no dependency either.
4. **The Nuxt module never replaces something of Nuxt.** A composable whose name Nuxt already imports gets the prefix `useUm`.
5. **The stylesheets of `@umstack/core/css` have types.** TypeScript 6 and 7 refuse `import '@umstack/core/css'` without them, and `next build` stops. Only the shared stylesheets changed. The component stylesheets, such as `@umstack/core/css/button`, still have none.
6. **`umstack.cdn.js` holds the whole library, and it is not published.** Publishing `@umstack/web`, which turns on the CDN addresses, needs the approval of the owner.
7. **Every form field takes part in a plain HTML form.** `um-input-otp` got a `name` attribute for this, and the Remix `InputOTP` a `name` prop. Each exception in `html-form-exceptions.ts` needs a reason, and the test fails when an exception is no longer true.

## Open question

`@umstack/react` has no `'use client'` directive, so a Next.js application needs its own client file even for one `Button`. Adding the directive to the interactive components would remove that step. It changes how every application with Server Components bundles the package, so it needs a decision of its own.

## Not checked

Nobody has opened these pages in a real browser yet. The Playwright tests (`e2e/frameworks.spec.ts`) and the visual scene (`playground/visual/scenes/frameworks.tsx`) are type-checked but were not run. The security policy and the integrity value of the one-file bundle have only jsdom tests.
