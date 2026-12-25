# Interaction hooks group (items 625–627, 631–637, 649)

Date: 2026-12-25

## Decision

Implemented all 11 interaction primitives in `@umstack/core` with matching `use*` hooks in `@umstack/react`, `@umstack/remix`, `@umstack/vue`, `@umstack/svelte`, and `@umstack/solid`, plus `inject*` functions in `@umstack/angular`. Vanilla JavaScript and Web Component consumers use the framework-free `@umstack/core` primitives directly, consistent with [docs/hooks.md](../hooks.md).

### Exported primitives and shared helpers for downstream groups

Wave 1 committed the four cross-group foundation helpers first (`ae7414f`):
- **626 Roving focus (`observeRovingFocus`, `rovingFocusNextIndex`):** single-Tab-stop roving `tabindex`, horizontal/vertical/2D-grid (`columns`) axes, RTL via `inlineArrowStep`, disabled/hidden skipping, nested group isolation, and dynamic DOM recovery via `MutationObserver`.
- **627 Focus trap (`trapFocus`, `tabbableElements`):** non-modal focus containment with stacked traps, initial focus targeting, focus restoration, and Escape callback. Native modal dialogs continue using `<dialog>.showModal()` via `DialogController`.
- **635 Drag (`observeDrag`, `initialDragState`):** mouse, touch, and keyboard (Space/Enter lift & drop, RTL-aware arrows + Shift fast step, Escape cancel) with threshold click-swallowing and `Announcer` live-region announcements.
- **649 Presence (`PresenceController`):** retains elements in the DOM during closing CSS animations/transitions, unmounts immediately under `prefers-reduced-motion: reduce` or zero exit motion, cancels cleanly on interrupted closing, and includes a fallback timeout if an animation event is dropped.

Followed by the remaining seven interaction helpers (`76024d5`):
- **625 Row selection (`RowSelection`):** Shift-range extend/shrink and range-deselect, select-all / indeterminate state, disabled row skipping, controlled and uncontrolled modes, and changing-data pruning (or `preserveHiddenSelection` for filtered/paginated tables).
- **631 Scroll lock (`lockScroll`, `isScrollLocked`):** reference-counted per `Document`, scrollbar gap compensation via logical `padding-inline-end` + `--um-scrollbar-width`, and iOS Safari fixed-body strategy with scroll position restoration.
- **632 Visual viewport (`getVisualViewportState`, `observeVisualViewport`, `SERVER_VISUAL_VIEWPORT`):** tracks `window.visualViewport` dimensions and mobile keyboard inset while ignoring pinch-zoom scale changes, SSR-safe.
- **633 Long press (`observeLongPress`):** sustained pointer or keyboard (Space/Enter) hold, movement-threshold cancellation, and trailing click / touch contextmenu suppression.
- **634 Swipe (`observeSwipe`):** passive pointer listeners with axis locking and scrollable-ancestor checks so native scrolling is never interrupted.
- **636 Page file drop (`observePageDrop`):** page-wide file drag-and-drop overlay state, non-file drag filtering, nested `dragenter`/`dragleave` depth tracking, and file validation via existing `selectUploadFiles` from `upload.ts`.
- **637 Clipboard image paste (`observePasteImage`, `extractClipboardImages`):** extracts deduplicated clipboard images via `selectUploadFiles` while leaving plain-text paste untouched.

## Existing component review

Inspected `KanbanController` (`kanban.ts`), `TransferListState` (`transfer-list.ts`), `SignaturePadState` (`signature-pad.ts`), and `CarouselController` (`carousel.ts`):
- Adopted `TransferListState`'s anchor/baseline Shift-range algorithm for `RowSelection`, `KanbanController`'s pointer threshold + click-swallow + Firefox Space-keyup guard + `Announcer` pattern for `observeDrag`, and reused `selectUploadFiles` from `upload.ts` in both `observePageDrop` and `observePasteImage`.
- Left `Kanban`, `TransferList`, `SignaturePad`, and `Carousel` implementations unchanged: `SignaturePad` handles freehand SVG stroke coalescing and pen/palm rejection; `Carousel` drives native CSS scroll-snap with endless `order` ring rotation; `Kanban` and `TransferList` own tight component-specific state machines whose bundle budgets and existing tests stay intact without adding indirection.

## Verification limits

- Core unit tests, shared cross-adapter contract tests across all 6 framework adapters, SSR checks, Oxlint, typecheck, and playground builds were run in Node/jsdom.
- Playwright browser spec (`e2e/interaction-hooks.spec.ts`) and visual scene (`playground/visual/scenes/interaction-hooks.tsx`) were authored and typechecked, but not executed in a browser per repository instructions until the owner requests browser runs. Real iOS Safari rubber-band scroll lock, physical device virtual keyboard resizing, and GPU-composited touch scrolling require browser/device verification.
