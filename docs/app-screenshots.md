# Real-App Screenshots Checklist

The playground reserves an **In real apps** section on every component page (`#<slug>/section-in-apps`) and an overview checklist at `#real-apps`.

To keep personal data out of the repository, all current slots display **invented sample mockups**. Replace them with sanitized captures from your own applications when ready.

## Privacy rules before capturing

1. Use synthetic test accounts and invented course, organization, and financial data.
2. Remove or blur real names, email addresses, phone numbers, student IDs, and tokens.
3. Capture at `1280×720` (or cropped tightly around the component and its surrounding context) in PNG or WebP.
4. Place each file in `playground/public/app-shots/` and update its slot in `playground/src/app-showcase-model.ts` (`status: 'provided'`, `imageSrc: '/app-shots/<file>'`).

## Priority pictures to provide first

| Component | Target filename | What to capture |
| --- | --- | --- |
| `button` | `playground/public/app-shots/button-toolbar.png` | Page header or form footer showing primary + secondary button hierarchy |
| `form` | `playground/public/app-shots/form-enrollment.png` | Multi-field form with synthetic input values and one validation message |
| `input` | `playground/public/app-shots/input-settings.png` | Form section with 2–3 labelled text inputs and helper text |
| `select` | `playground/public/app-shots/select-faculty-filter.png` | Filter bar or form row with 1–2 Select fields |
| `table` | `playground/public/app-shots/table-gradebook.png` | Data table populated with synthetic names, status chips, and row actions |
| `modal` | `playground/public/app-shots/modal-edit-dialog.png` | Open modal dialog with form content and visible backdrop |
| `drawer` | `playground/public/app-shots/drawer-filters.png` | Open side filter drawer beside a list or table |
| `tabs` | `playground/public/app-shots/tabs-course-detail.png` | Detail page header with active and inactive tabs visible |
| `command-palette` | `playground/public/app-shots/command-palette-quick-jump.png` | Open Cmd/Ctrl+K search palette with grouped synthetic items |
| `line-chart` | `playground/public/app-shots/line-chart-attendance.png` | Dashboard panel with a LineChart on synthetic weekly numbers |
| `bar-chart` | `playground/public/app-shots/bar-chart-faculty-enrollments.png` | Dashboard card showing a BarChart with sample categories |
| `kanban` | `playground/public/app-shots/kanban-approval-board.png` | Kanban board with 3–4 columns and invented cards |
| `date-picker` | `playground/public/app-shots/date-picker-exam-schedule.png` | Form with DatePicker popup open on a sample month |
| `toast` | `playground/public/app-shots/toast-save-confirmation.png` | Screen corner showing an active Toast notification with Undo |
| `sidebar-nav` | `playground/public/app-shots/sidebar-nav-workspace-shell.png` | Application sidebar navigation next to a sample workspace page |

Every other component in `playground/src/registry.ts` automatically receives a placeholder slot at `playground/public/app-shots/<slug>-usage.png` and appears under **All components** on `#real-apps`.
