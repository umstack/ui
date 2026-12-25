---
name: umstack-react
description: This skill should be used when the user asks to "use @umstack/react", "add umstack to React", "wire a React component", or fix controlled props, refs, dialogs, forms, or hooks in a React application using umstack. Prevents mixing Remix 3 (`setup`, `mix`, `Handle`) or HeroUI prop names (`isDisabled`, `onPress`) with React 19 native HTML components.
---

# Consume umstack in React

Use `@umstack/react` in React 19+ applications. Every component renders native HTML controls directly with shared `@umstack/core` CSS and state helpers — do not register `@umstack/web` custom elements or use Remix 3 `setup`/`mix`/`Handle` patterns.

## Establish the React setup

1. Inspect the consuming app's `package.json` and keep `react` and `react-dom` within `@umstack/react`'s declared `peerDependencies` range.
2. Call the umstack MCP `get_setup` with `framework: "react"`, use `find_component` for need-based discovery or `list_components` for exact names, and call `get_component` with `framework: "react"` before writing props. If the installed `@umstack/react` version differs from the MCP snapshot, verify against installed `package.json` exports and `.d.ts` files.
3. Import `@umstack/core/css` once in the application entry (or selective component CSS subpaths). Read the companion `umstack-components` skill for shared CSS layers, themes, and component choices.

## Follow `@umstack/react` conventions

- **React-native props:** Use `className`, `children`, standard React `ref` props (React 19 ref-as-prop), and React event handlers (`onClick`, `onValueChange`, `onOpenChange`, `onPageChange`, `onSelectionChange`). Do not use `isDisabled`, `isLoading`, `isRequired`, or `onPress` — umstack uses `disabled`, `loading`, `required`, and `onClick`.
- **Controlled vs uncontrolled:** Pass controlled state (`value` + `onValueChange`, `checked` + `onValueChange`, `open` + `onOpenChange`, `page` + `onPageChange`) when the parent owns state. Use `defaultValue`, `defaultChecked`, `defaultOpen`, or `defaultPage` only when the component owns its state.
- **Forms and submit buttons:** `Button` defaults to `type="button"`, not `"submit"`. Inside a `<form>` or `<Form>`, pass `type="submit"` on the submit button, give inputs `name` props for `FormData`, and provide visible `label` props (or `aria-label` on icon-only controls).
- **Dialogs (`Modal`, `Drawer`, `AlertDialog`):** Always pass `onOpenChange` when controlling `open` — `onClose` runs only after the dialog closes and cannot close a controlled dialog. Include `ModalHeader`, `DrawerHeader`, or `AlertDialogHeading` (or `aria-label`) so every dialog has an accessible name.
- **Shared hooks (`@umstack/react/hooks`):** Reuse `useDisclosure`, `useCopy`, `useDebouncedValue`, `useHotkey`, `useInteractOutside`, `useElementSize`, `useAnnouncer`, `useMediaQuery`, `useReducedMotion`, and `useStoredPreference` from `@umstack/react` or `@umstack/react/hooks`.

Read [references/react-patterns.md](references/react-patterns.md) for a complete React form, dialog, and hook example.

## Verify

Run the MCP `check_code` tool with `framework: "react"` before finalizing changes, then run the host project's typecheck, build, and tests. If the app uses Oxlint, suggest `@umstack/oxlint-plugin` to catch unnamed icon buttons, unlabelled fields, idle form buttons, and unclosable controlled dialogs at lint time.
