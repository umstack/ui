---
"@umstack/core": minor
"@umstack/web": minor
"@umstack/remix": minor
"@umstack/react": minor
"@umstack/vue": minor
"@umstack/svelte": minor
"@umstack/solid": minor
"@umstack/angular": minor
"@umstack/mcp": minor
---

Add seven data-display and diagram components across `@umstack/core` and all seven framework adapters (`web`, `remix`, `react`, `vue`, `svelte`, `solid`, `angular`), each with its own subpath export and stylesheet:

- `OrgChart` (`org-chart`): interactive organization chart with search, RTL keyboard navigation, and vertical/horizontal layouts.
- `FlowDiagram` (`flow-diagram`): approval-route flow diagram with stages, parallel branches, routes that return to an earlier step, and step details.
- `ComparisonTable` (`comparison-table`): side-by-side plan/version comparison table with differences-only filtering, sticky headers, and collapsible groups.
- `PivotTable` (`pivot-table`): multidimensional pivot table with hierarchical row groups, totals computed from the records, `locale`, sorting, aggregation switching, and automatic row virtualization.
- `CommentThread` (`comment-thread`): nested comment discussion with inline reply forms that keep the text until a slow save succeeds, safe text and links, and thread/comment resolved states.
- `ActivityFeed` (`activity-feed`): chronological activity feed that joins similar adjacent events of one day into expandable groups, with filtering and pagination.
- `SeatMap` (`seat-map`): interactive seat map and 2D floor plan with zoom controls, 2D keyboard navigation, accessibility markers, and native form participation.

React, Remix, Vue, Svelte, and Angular send their content in the server HTML. Focus, typed text, and scroll position stay when the data changes.
