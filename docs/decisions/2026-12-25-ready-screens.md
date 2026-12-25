# Ready screens in the playground (items 695–707)

Date: 2026-12-25

## Decision

Items 695–707 are complete example screens made of the existing components. They are not library components, so no public
package exports them. The playground shows them in the **Screens** (`Екрани`) category, one address per screen
(`#screen-auth`, `#screen-list` and so on).

**The code on the page is the code that runs.** The example tabs read the source files of the live screen with `?raw`,
together with every file they import, and give each file its own copy button. An earlier version kept separate short
snippets; they showed less than the live screen and nothing compared the two.

One folder per screen, in [playground/src/screens](../../playground/src/screens):

- `<name>/<name>.ts` holds the texts (English and Ukrainian), the sample request, and the rules as plain functions. It
  imports no framework.
- One file per framework only keeps the state and draws it.
- `ScreenFrame` (one per framework) owns the title, the message line, and the loading, error and empty states. It asks
  again through the same request, and moves focus to the screen before the pressed button disappears.
- [screen.css](../../playground/src/screens/screen.css) has layout only. Colours, controls and tables come from the
  components. [report.css](../../playground/src/screens/report/report.css) has the rules for paper.

The page loads only the open screen in the open framework.

## Choices worth knowing

- **Props:** `locale`, `headingLevel` and `load`. A person who copies a screen replaces `load` with a real request.
- **Sign-in (695):** a wrong address and a wrong password give the same answer, and sign-up and reset go to the code step
  for any address. Nothing is sent or stored. The code has one ordinary field, because `InputOTP` has no way to connect an
  error message.
- **Export (705):** the CSV file starts with a byte order mark, uses `;` in Ukrainian (Excel with Ukrainian settings
  expects it), and puts an apostrophe before a cell that a spreadsheet would run as a formula. JSON keeps the raw values.
- **Paper (706):** print rules hide everything except the element with the class `screen-print`, also when the report sits
  deep inside another page.
- **Vue compiler:** the playground now has `@vitejs/plugin-vue` and `vue-tsc`, because the Vue screens are the same
  single-file components that people copy.

## Library fixes made for the screens

- `@umstack/web`: Alert, Card, Chip, Link and Toggle Button lost or doubled their content when a page moved them, for
  example into a table.
- `@umstack/angular`: a breadcrumb link had no text, and fields without a name got the name "null".

## Second pass (components from other groups)

The groups of this list were built at the same time, so the screens use only what `merge/umstack-250` had on 25 December 2026. When the other groups are combined, these parts can replace what the screens do today:

| Item | Screen | Today | Parts from other groups |
| --- | --- | --- | --- |
| 695 | `#screen-auth` | `Input` for passwords, `Input type="tel"` for the code (`InputOTP` cannot show an error) | Password field with show button and clear rules (509), Consent field (532) |
| 696 | `#screen-list` | `SearchInput` + `Select` + `Table`, filters kept in the screen | Filter builder (520), table URL state hook (624), bulk selection action bar (591), multi-row Shift selection (625) |
| 697 | `#screen-detail` | `Breadcrumbs` + `Tabs` + `Timeline`; Vue, Svelte and Angular handle tab keys in the screen | Page header component (587), Comment thread with replies & resolved (560), Activity feed grouping (562), Relative time (550) |
| 698 | `#screen-settings` | `Tabs` + own comparison with the saved values + `Select` for the time zone | "You have unsaved changes" bar (592), Time zone picker (523), Unsaved-form warning hook (619), Settings list rows (566) |
| 699 | `#screen-members` | One email `Input` + list of invitations, undo in the message line | Tag input for bulk email invites (501), Inline "Are you sure?" popover for revoke/remove (594), Org/account switcher (589) |
| 700 | `#screen-approvals` | Two columns that become one on a phone + `Card` + `Textarea` | Two columns that become tabs on a phone (614), Status dot with text (554), Side non-blocking inspector panel (596) |
| 701 | `#screen-dashboard` | `Stat` + `LineChart` + `BarChart` + `DonutChart` | Stacked/grouped bars (568), Area chart (569), Target line (571), Compare with previous period (581), Export chart as PNG/CSV (579) |
| 702 | `#screen-chat` | `ChatMessageList` + `ChatMessage` with sources, plain text | Safe Markdown viewer (547), Code block with syntax colours (546), Reaction bar (561) |
| 703 | `#screen-files` | `TreeView` + `Upload` + `Table` | Drop files anywhere on page hook (636), Storage usage meter (553), Image gallery preview (556), File viewer integration |
| 704 | `#screen-notifications` | `Table` of `Switch` controls + `Select` for the digest and quiet hours | Settings list rows (566), Notification centre preview (590), Working-hours / quiet-hours editor (507) |
| 705 | `#screen-audit-log` | `SearchInput` + `Select` + `Table` + CSV and JSON files | Log viewer with levels/follow (545), JSON collapsible viewer (544), Filter builder (520), Relative time (550) |
| 706 | `#screen-report` | `report.css` + `window.print()` + `Stat` + chart + `Table` | Print-one-part-of-page hook (644), Comparison table (542), Export chart as PNG/CSV (579) |
| 707 | `#screen-onboarding` | `Progress` + `Checkbox` list + `Card` with the result | Result page for completion celebration (563), Empty-state illustrations in theme colours (681), Confetti/reduced-motion check (654) |

## Library limits that the screens work around

- Tabs in Vue, Svelte and Angular do not change the selected tab themselves, and Upload there has no event with the files.
- Some texts cannot be translated: "Clear input", "Clear selection", the names of the `InputOTP` cells, the name of
  `Breadcrumbs`, the direction words of `Stat`, and the size text of `Upload`.

## Verification limits

- The Node tests mount every screen in all seven frameworks in jsdom: one test of its behaviour, one of its loading,
  error and empty states. jsdom has no layout, so it proves nothing about phone width, colours or paper.
- [e2e/ready-screens.spec.ts](../../e2e/ready-screens.spec.ts) covers phone width, accessibility scans, printing and
  right-to-left text. It was written but not run: browser runs wait for the owner.
- The scene [ready-screens.tsx](../../playground/visual/scenes/ready-screens.tsx) shows the real approvals screen. It has
  no images yet, so the visual job fails until `pnpm test:visual --update -g ready-screens` is run and the images are
  reviewed.
