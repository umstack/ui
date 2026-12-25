---
"@umstack/core": minor
"@umstack/web": minor
---

Add progressive modern browser platform mechanisms with fallbacks (items 685–694): feature detection (`detectBrowserFeatures`), donut `@scope` proof styles (`Card`, `Alert`, `Badge`), parent container style queries (`Chip`, `Alert`, `Badge`) with `syncContainerStyleFallback`, `SearchHighlightController` (`CSS.highlights` with `<mark>` fallback), `connectCommandInvokerFallback` and `DialogController`/`UmDialogBase` `commandfor`/`command` integration, `:open` pseudo-class proof rules (`Accordion`, `Modal`, `Select`), `PopoverSourceTracker` and `ToggleEvent.source` support in `UmPopover`/`UmDropdown`, strict CSP/Trusted Types utilities (`createSvgIcon`, `createTrustedHtmlPolicy`, `AdoptedStyleManager`) removing all `innerHTML` and `cssText` sinks from core and web, opt-in `appearance: base-select` (`styled-picker`) on `Select`, and direction-aware `runViewTransition` / `HistoryDirectionTracker`.
