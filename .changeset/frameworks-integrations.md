---
"@umstack/core": minor
"@umstack/web": minor
"@umstack/remix": minor
"@umstack/vue": minor
"@umstack/angular": minor
---

Use umstack with more frameworks:

- `@umstack/vue/nuxt` is a Nuxt 4 module. It imports the components and composables by itself and adds the styles.
- `ng add @umstack/angular` adds `@umstack/core`, the stylesheet and, if you want, a light or dark theme to an Angular application.
- `@umstack/web` has one file for pages without a bundler, `dist/umstack.cdn.js`. It holds every `um-*` element and the styles, and works under a strict style policy.
- `um-input-otp` and the Remix `InputOTP` take a `name`, so a plain HTML form sends and resets the code.
- The Vue `Select` shows the selected option in server-rendered HTML.
- `import '@umstack/core/css'` passes the type check of TypeScript 6 and 7.
