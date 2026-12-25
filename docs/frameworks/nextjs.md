# Next.js 16 (App Router and Server Components)

Target versions reviewed on 2026-12-25: **Next.js `16.5+`**, **React `19.3+`**, **`@umstack/react`**.
Runnable example: [examples/nextjs/](../../examples/nextjs/).

## 1. Load shared styles once in `app/layout.tsx`

Import `@umstack/core/css` in the root layout so every Server and Client Component shares the same cascade layers and `--um-*` theme tokens:

```tsx
import '@umstack/core/css'
```

Add `transpilePackages: ['@umstack/core', '@umstack/react']` in [next.config.ts](../../examples/nextjs/next.config.ts) when consuming from a monorepo or local workspace link.

## 2. Respect the Server / Client boundary

- **Server Components (default):** Keep data fetching, static cards, headings, and layout on the server using native HTML and `@umstack/core` classes (`.card`, `.card-header`, `.card-body`) for zero client JavaScript.
- **Client Components (`'use client'`):** Interactive `@umstack/react` components use hooks (`useState`, `useEffect`, `useLayoutEffect`, `useId`) and event handlers. Place them in a `'use client'` module (for example [EnrollmentForm.tsx](../../examples/nextjs/app/components/EnrollmentForm.tsx)) and pass serializable props from the Server Component page ([page.tsx](../../examples/nextjs/app/page.tsx)).
- **Subpath imports:** Prefer `@umstack/react/input`, `@umstack/react/select`, `@umstack/react/button` over the root barrel so each route downloads only the components it uses.
- **Browser-only widgets:** For canvas/pointer widgets that should not run during SSR (such as `SignaturePad`), load them lazily with `next/dynamic(..., { ssr: false })` inside a Client Component.

## 3. Theme and RTL

Set `data-theme="dark"` (or `"light"`) and `dir="rtl"` on `<html>` in `app/layout.tsx`. All `@umstack/core` stylesheets use logical properties and theme custom properties without runtime JS.
