# App navigation component family

Date: 2026-12-25

## Decision

Implemented the 12 items of the `app-navigation` group (582–589, 593, 595, 607, 608) in `@umstack/core` and all seven adapters (`@umstack/web`, `@umstack/react`, `@umstack/remix`, `@umstack/vue`, `@umstack/svelte`, `@umstack/solid`, `@umstack/angular`):

- **Extended existing components:**
  - `SidebarNav` (588): added `collapsible`, controlled/uncontrolled `collapsed`/`defaultCollapsed`, `onCollapsedChange`, collapse toggle button (`aria-expanded`), and icon-rail styling with tooltip fallbacks for folded `NavLink` items.
  - `Breadcrumbs` (607): added `maxItems`, `itemsBeforeCollapse`, `itemsAfterCollapse`, `expandLabel`, and an interactive overflow ellipsis menu (`computeBreadcrumbCollapse`, `BreadcrumbsCollapseController`) keeping hidden parent links as real `<a>` elements. A choice in the menu clicks the original link, so a router handler on it still runs.
- **New components:**
  - `AppFrame` (582): shared responsive application shell combining header, collapsible sidebar, main content, optional aside, mobile drawer, and phone bottom navigation, with built-in skip link, Escape dismissal, and focus restoration.
  - `BottomNav` (583): phone bottom tab bar rendering real `<a href>` items (with `safeNavigationHref` filtering unsafe `javascript:`/`data:`/`vbscript:` schemes), active `aria-current="page"`, badges, safe-area inset support, and RTL-aware roving arrow navigation.
  - `TabBar` (584, 585): tabs that do not fit move into a "More" menu. Every tab stays in the page, hidden when it is in the menu, so its width can always be measured with the same code as `OverflowList`. The current tab always stays in the row. Tabs close with the cross, Delete, or a "Close" button for the current tab, which appears on keyboard focus; the crosses are hidden from screen readers, because a tab list and a menu may contain only tabs and menu items. Tabs move with `Alt+Arrow`, by dragging, or with two buttons for the current tab, which work with a single tap. Pinned tabs stay first. A close or a move is announced only after the owner has changed the items.
  - `TableOfContents` (586): hierarchical page contents with real `#id` links, active section tracking via `IntersectionObserver` / scroll fallback (`resolveActiveTocId`), and `aria-current="location"`.
  - `PageHeader` (587): unified page header combining title, description, breadcrumbs slot, actions slot, and real-link navigation tabs (`aria-current="page"`).
  - `AccountSwitcher` (589): organization and account switcher with grouped items, Ukrainian-aware search (`foldSearchText`) and real `<a href>` links for URL-backed workspaces/actions. It is a plain disclosure, not `role="menu"`: the panel has a search field and links, which a menu may not contain. Focus returns to the button after a choice or Escape.
  - `NavigationProgress` (593): top loading bar with Navigation API (`navigation.navigate` / `navigatesuccess` / `navigateerror`) auto-tracking when available, manual `active`/`value` control, configurable `delay` to avoid flashing on instant transitions, trickle curve, and `prefers-reduced-motion` support.
  - `MegaMenu` (595): wide multi-column site navigation keeping direct top-level links as real `<a href>` elements, multi-column link grids, featured card, footer links, RTL-aware horizontal arrow switching, and Escape focus return.
  - `HelpPanel` (608): page-context-aware help panel (`resolveHelpContext` supporting exact, wildcard prefix, and fallback rules), native `<details>` articles, cross-topic search via `foldSearchText`, real resource links, keyboard shortcut list, and Escape dismissal.

## Architectural boundaries

- Every link across all components stays a real `<a href>` with `safeNavigationHref` sanitization and zero router lock-in.
- Shared state calculations, view builders, and DOM controllers live in `@umstack/core` with disposable `connect()`/`disconnect()` lifecycles; adapters render native HTML and never wrap `um-*` custom elements.
- Each component has its own self-contained CSS file in `packages/core/src/css/` using logical CSS properties (`inline-start`/`inline-end`) and existing `--um-*` tokens so no component loads another component's stylesheet.
- Overlays (590–592, 594, 596–606, 609) were left untouched for the parallel `overlays` group.
- `scripts/bench/bundle-sizes.json` was not committed per integration rules; `pnpm size` was run to verify bundle isolation.

## Verification limits

- Core unit tests, cross-adapter contract suites across all seven adapters, React SSR checks, full workspace build, export check, typechecks, Oxlint, Knip, direction check, component guide check, playground tests, and MCP tests run in Node/jsdom.
- Real browser verification (Playwright `e2e/app-navigation.spec.ts` and visual scenes in `playground/visual/scenes/`) was authored but not executed pending owner permission for browser runs.
