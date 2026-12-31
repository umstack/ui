# Next.js 16 (App Router and Server Components)

Example: [examples/nextjs/](../../examples/nextjs/). It is built and served with Next.js 16.5 and React 19.3 by `pnpm build:examples nextjs`.

## Setup

```sh
npm install @umstack/react @umstack/core
```

Import the styles once, in `app/layout.tsx`:

```tsx
import '@umstack/core/css'
```

Nothing else is needed. `next.config.ts` needs no `transpilePackages` when the packages come from npm.

## Server and client components

`@umstack/react` has no `'use client'` directive. A component that uses state, effects, context or event handlers therefore fails when you import it straight into a Server Component. Put such components in your own file that starts with `'use client'`, as [EnrollmentForm.tsx](../../examples/nextjs/app/components/EnrollmentForm.tsx) does.

These components work directly in a Server Component. The browser downloads no code for them ([CourseSummary.tsx](../../examples/nextjs/app/components/CourseSummary.tsx)):

| Import | Components |
| --- | --- |
| `@umstack/react/badge` | `Badge` |
| `@umstack/react/breadcrumbs` | `Breadcrumbs`, `BreadcrumbItem` |
| `@umstack/react/card` | `Card`, `CardHeader`, `CardBody`, `CardFooter` |
| `@umstack/react/chip` | `Chip` |
| `@umstack/react/code` | `Code` |
| `@umstack/react/divider` | `Divider` |
| `@umstack/react/empty-state` | `EmptyState` |
| `@umstack/react/floating-action` | `FloatingAction` |
| `@umstack/react/kbd` | `Kbd` |
| `@umstack/react/key-value` | `KeyValue`, `KeyValueItem` |
| `@umstack/react/layout` | `Stack`, `Grid`, `Container`, `AspectRatio` |
| `@umstack/react/link` | `Link` |
| `@umstack/react/progress` | `Progress` |
| `@umstack/react/progress-circle` | `ProgressCircle` |
| `@umstack/react/skeleton` | `Skeleton` |
| `@umstack/react/spacer` | `Spacer` |
| `@umstack/react/spinner` | `Spinner` |
| `@umstack/react/stat` | `Stat` |
| `@umstack/react/table` | `Table`, `TableHeader`, `TableBody`, `TableFooter`, `TableRow`, `TableColumn`, `TableCell` |
| `@umstack/react/timeline` | `Timeline`, `TimelineItem` |

- Everything else needs `'use client'`. That includes components that look static: `Button`, `Alert`, `Avatar`, `Image` and `User`.
- A listed component needs `'use client'` too as soon as you pass it an event handler such as `onClose` or `onPress`. A Server Component cannot send a function to the browser.
- `Breadcrumbs` needs `'use client'` when you set `maxItems`, because the menu for the hidden part of the path runs in the browser.
- Import from the subpath, not from `@umstack/react`. The root file also loads the interactive components.
- A Server Component cannot read `I18nProvider`, so the built-in text of these components is English there. Pass the name yourself, for example `aria-label` on `Breadcrumbs` or `label` on `Spinner` and `ProgressCircle`, or render the component from a `'use client'` file.

[scripts/tests/server-components.test.mjs](../../scripts/tests/server-components.test.mjs) renders this table with the server build of React.

## Passing data

Pass plain values from the page to the client file, for example the `options` of a `Select`. Functions, class instances and other values that React cannot serialize do not cross that border.

## Theme and direction

Set `data-theme="dark"` or `"light"` and `dir="rtl"` on `<html>` in `app/layout.tsx`.
