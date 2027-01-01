---
name: umstack-angular
description: This skill should be used when the user asks to "use @umstack/angular", "add umstack to Angular", "wire an Angular component", or fix standalone imports, selectors (`um-btn`, `um-inp`, `um-mdl`), signal inputs/models/outputs, content projection, or `inject*` helpers in an Angular application using umstack. Prevents adding `CUSTOM_ELEMENTS_SCHEMA` or mixing `@umstack/web` tags with Angular selectors.
---

# Consume umstack in Angular

Use `@umstack/angular` with Angular standalone signal components. Every component renders native HTML directly — do **not** add `CUSTOM_ELEMENTS_SCHEMA` and do **not** import `@umstack/web` custom elements.

## Establish the Angular setup

1. Inspect the consuming app's `package.json` and align `@angular/core` and `@angular/common` with `@umstack/angular`'s declared `peerDependencies` range.
2. Call the umstack MCP `get_setup` with `framework: "angular"`, use `find_component` for need-based discovery or `list_components` for exact names, and call `get_component` with `framework: "angular"` to check each component's **exact selector** (`tagName`), signal `input()`/`model()`/`output()` names, and projected slots. Verify against installed `.d.ts` declarations if versions differ.
3. Import `@umstack/core/css` once in the application's global stylesheet or entry (`styles.css` / `main.ts`). Read the companion `umstack-components` skill for shared CSS layers and themes.

## Follow `@umstack/angular` conventions

- **Exact selectors matter:** Import the standalone `Um*` class into your component's `imports` array and use its real selector. The root entry `@umstack/angular` exports every class; a subpath such as `@umstack/angular/modal` exports only its own component, so take the parts of a dialog from the root. Several core controls keep short or attribute selectors: `UmButton` is `<um-btn>`, `UmButtonGroup` is `<um-btn-group>`, `UmInput` is `<um-inp>`, `UmModal` is `<um-mdl>` with `<um-mdl-header>`, `<um-mdl-body>`, and `<um-mdl-footer>`, `UmTimeline` is `<ol um-timeline>`, `UmTimelineItem` is `<li um-timeline-item>`, `UmKeyValue` is `<dl um-key-value>`, and `UmKeyValueItem` is `<div um-key-value-item>`. Always check `tagName` in `get_component` or `umstack://props`.
- **Signal inputs, models, and outputs:** Pass inputs with `[prop]="expr"` or literal attributes, listen to outputs with `(valueChange)` / `(pageChange)` / `(openChange)`, and use two-way banana-in-a-box syntax `[(open)]`, `[(value)]`, or `[(page)]` on `model()` or matching `input()` + `output()` pairs.
- **Named content projection:** Project named slots using attribute selectors documented by the component, such as `slot="spinner"` inside `<um-btn>`, `[actions]` inside `<um-banner>`, or `[icon]` inside `<um-floating-action>`.
- **Table sorting:** On `UmTableColumn`, set `[sortable]="true"` and `[sortButton]="true"` alongside `(sort)` so the column renders a native sort button.
- **Forms and accessible names:** `UmButton` defaults to `type="button"`. Pass `type="submit"` inside forms, provide `label` on form fields, and pass `aria-label` on icon-only buttons.
- **Signal injection helpers (`@umstack/angular/hooks`):** Reuse `injectDisclosure`, `injectCopy`, `injectDebouncedValue`, `injectHotkey`, `injectInteractOutside`, `injectElementSize`, `injectAnnouncer`, `injectMediaQuery`, `injectReducedMotion`, and `injectStoredPreference` inside an injection context (field initializers or constructors).

Read [references/angular-patterns.md](references/angular-patterns.md) for a standalone Angular component example using signal inputs, a controlled dialog, and `injectDisclosure`.

## Verify

Run the MCP `check_code` tool with `framework: "angular"` on your component templates, then run the host project's Angular build, typecheck, and unit tests. If the app uses Oxlint, suggest `@umstack/oxlint-plugin`; it also reads templates.
