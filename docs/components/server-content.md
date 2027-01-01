# Content that core builds

Core builds the whole content of 23 components, and each adapter renders only the outer element:

- [code and text](code-and-text.md): JsonViewer, LogViewer, CodeBlock, MarkdownViewer, FormulaViewer, ExpandableText;
- diagrams and tables: OrgChart, FlowDiagram, ComparisonTable, PivotTable, VirtualTable, CommentThread, ActivityFeed, SeatMap;
- schedules: EventCalendar, Timetable, AgendaList, GanttChart, ResourcePlanner;
- fields: RichSelect, RangeSlider, EditableText;
- menus: Menubar.

Core describes the content as plain data. Every adapter makes elements and text from it, never HTML from a string. So text in your data stays text, and the components work with `require-trusted-types-for 'script'`; see [strict CSP](../strict-csp.md).

## What each adapter sends from a server

| Adapter | In the server HTML | In the browser |
| --- | --- | --- |
| React, Remix, Vue, Svelte | The whole content. | The same elements stay when the page hydrates. |
| Angular | The whole content. | The same elements stay when hydration is on. |
| Solid | Nothing from the published package, which contains browser code only. The source code sends the whole content when an application compiles it for a server. | The content appears when the script runs. |
| Web Components | Nothing. For the code and text viewers, put the text inside the element. | The content appears when the script runs. |

- Later updates change only what differs. Focus, typed text, selected text, and scroll position stay.
- Do not change the content of these elements yourself. The next update removes your change.
- Pass `locale` and `timeZone` where a component has them, so that a server and a browser give the same text. A schedule without `timeZone` shows the hours of the server first, and the browser corrects them.
- Styles in the content, such as the size of a Gantt bar, are style attributes in server HTML. When the policy of the page blocks them, the component sets them again when it connects.
