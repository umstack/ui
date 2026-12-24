---
name: review-adapter-parity
description: Audit a component or feature for API, export, accessibility, state, form, and test-contract parity across all seven umstack adapters (web, remix, react, vue, svelte, solid, angular). Use when reviewing cross-adapter changes or checking whether an adapter has feature parity before closing a gap.
---

# Review adapter parity

Component export availability is not proof of behavioral parity. Inspect actual source files across all seven adapters before making parity claims.

## Steps

1. **Establish the contract baseline**
   - Read shared types/helpers/CSS in `packages/core/src/`, the relevant hand-authored contract in `docs/components/` (if any), `docs/components/native-html.md`, `docs/components/accessibility.md`, and `docs/heroui-parity.md`.
   - Check whether a shared test contract exists in `packages/core/test-support/`.

2. **Compare all seven adapters (`web`, `remix`, `react`, `vue`, `svelte`, `solid`, `angular`)**
   - Read each package's `AGENTS.md` and the component's source + `src/index.ts` + `package.json` `exports`.
   - Check every dimension:
     - **Exports & subpaths:** root barrel export, `./<slug>` subpath export, matching runtime & declaration targets.
     - **Rendering model:** native HTML control vs custom-element wrapper vs ARIA composite; shared core CSS import (`@umstack/core/css/<slug>`) and matching `data-*` attributes.
     - **State ownership:** controlled value vs `default*` uncontrolled initial value; controlled rejection (owner keeps value when callback does not update prop); current callback used after re-render.
     - **Forms & timing:** native form participation (`name`, `value`, `required`, `disabled`, `readOnly`), DOM/form state synchronized *before* invoking callbacks, and microtask-deferred `reset` handling so listeners can cancel reset.
     - **Accessibility & keyboard:** accessible names, `aria-describedby` merging, focus restoration, RTL arrow handling, disabled/read-only guards.
     - **Lifecycle cleanup:** listeners, observers, timers, and controllers disposed on unmount/disconnect.
     - **Contract tests:** whether the adapter runs the matching `packages/core/test-support/` contract.

3. **Report concrete findings**
   - Produce a concise per-adapter matrix (`web`, `remix`, `react`, `vue`, `svelte`, `solid`, `angular`) citing `file:line` for every verified gap or behavioral divergence.
   - Separate verified code facts from unverified runtime/browser behavior.
