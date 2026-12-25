# Build the 250 umstack ideas in groups

Date: 2026-12-25

## Decision

The owner read the list of 250 new umstack ideas (items 501-750) and said: "Run agents and implement all. Add items
into playground. Add high quality tests." The items are built in groups. Each group has its own branch, and finished
groups are combined on `merge/umstack-250`. Merging that branch into `main`, pushing and publishing are separate
decisions of the owner.

Agents on Gemini 4 Neon write the groups, as [AGENTS.md](../../AGENTS.md) asks. After a group is finished, a
Claude Opus agent reviews its branch and fixes what it finds, before the group is combined. The owner asked for this on
25 December: "Run opus review and fix when neon finish". If the Gemini
limit runs out, Claude Opus builds the rest ("If you run out of neon - run opus for umstack").

## Groups and owners of shared helpers

| Wave | Group | Items | Shared helpers it owns |
| --- | --- | --- | --- |
| 1 | interaction-hooks | 625-627, 631-637, 649 | roving focus, focus trap, drag, swipe, scroll lock, closing animation |
| 1 | state-hooks | 619-624, 628-630, 638-648 | drafts, unsaved changes, busy action, undo, table address |
| 1 | languages | 664-670, 673 | plural forms, sorting, layout and apostrophe search, amount in words |
| 1 | themes | 674-684 | density, theme from one colour, motion names, icon package |
| 1 | charts-bars | 568-571, 577, 581 | stacked series, target lines |
| 1 | date-fields | 504-508, 525 | month, week, duration and repeat rules |
| 1 | form-basics | 501-503, 509-515, 532, 534 | tag input, repeatable rows |
| 1 | layout | 610-618 | container visibility, overflow count |
| 2 | charts-shapes | 572-576, 578-580 | zoom, export |
| 2 | pickers | 516, 520-524, 526 | filter model |
| 2 | wizard-and-editors | 517-519, 533 | text editor |
| 2 | media-fields | 527-531 | camera and microphone access |
| 2 | media-viewers | 555-559 | |
| 2 | code-and-text | 544-549 | Markdown and highlighting |
| 2 | small-display | 550-554, 561, 563, 564, 566, 567 | relative time |
| 2 | schedules | 535-539 | event layout |
| 2 | diagrams-and-tables | 540-543, 560, 562, 565 | |
| 2 | app-navigation | 582-589, 593, 595, 607, 608 | app frame |
| 2 | overlays | 590-592, 594, 596-606, 609 | overlay queue |
| 3 | ready-screens | 695-707 | |
| 3 | frameworks | 708-717 | |
| 3 | developer-tools | 718-726, 732 | |
| 3 | agent-tools | 727-731 | |
| 3 | accessibility | 650-663 | |
| 3 | quality | 733-742 | test helpers for applications |
| 3 | docs-site | 743-750 | |
| 3 | browser-features | 685-694 | |
| 2 | localization | 671, 672 and the section below | language setting, built-in texts, formatters |

On 25 December the owner then said: "Run all umstack at once". All groups run at the same time, so the waves are now
only the order in which finished groups are combined. A group of wave 3 works with the components that exist when it
starts and writes checks, guides and lists that pick up new components by themselves. After waves 1 and 2 are combined it
gets a second, short pass over the new components.

## Localization

On 25 December the owner added: "Add localization. Check React Aria for ideas and implement". This is one more group,
the 28th. It takes the ideas of React Aria's internationalization (one language setting for the whole app, translated
built-in texts, formatters, number and date input by language, right-to-left), not its code. Texts given as props keep
priority over the built-in ones. Built-in texts start with English, Ukrainian, Polish and German; an application can add
any other language. The new components of the other groups are connected in a second pass.

Later the same day the owner asked: "add more lang for playground". The coordinating agent chose the languages and the
steps, the owner did not name them: the playground interface gets Polish, German, French, Spanish and Arabic next to
English and Ukrainian. The library still ships four languages; French, Spanish and Arabic are added in the playground
the way an application adds its own language. The long component descriptions are translated in the second pass, when
the groups no longer change them.

## Playground for people and for AI

On 25 December the owner said: "Playground must be pleasant to use for ai and understand for humans in case they would
like to work manually and read docs". This is the 29th group, `playground-people-ai`. It starts when docs-site,
agent-tools and localization are combined, because they change the same files.

- For AI: the build also writes plain text pages (`llms.txt`, one Markdown file per component and framework, guides,
  the props list) from the sources of the site. A component page has content without JavaScript and a real address; the
  old `#` addresses keep working.
- For people: the first screen says what umstack is and how to start, words are plain, examples follow the chosen
  framework, and guides can be read from start to end.
- Only public text goes there, through the allowlist of the docs-site group. Publishing the site stays a separate owner
  decision.

## Limits

- Browser, Playwright and visual runs need the owner's permission. Until then their specs are written but not run.
- Items 660, 661 and 737 need real devices or a person. The groups prepare the scripts and guides for them.
- Item 732 needs the owner's Figma account for the last step.

## One view module instead of two (second pass)

Two groups wrote the same idea at the same time: content described once as data, printed by a server and patched in the
browser. `packages/core/src/view.ts` (code and text) lets every adapter render real nodes. `packages/core/src/element-view.ts`
(diagrams and tables) gives a server an escaped HTML string. Move the seven diagram and table components to `view.ts`, delete
`element-view.ts`, `element-view-controller.ts` and the `server-view` files of the adapters, and remove the `server.html`
exception from `scripts/check-csp.mjs`. Keep the behaviour that their tests protect: focus and typed text stay on every update.
