/**
 * Component pages that do not pass the check of headings, page regions and spoken names yet. Their status row says so.
 * The list only gets shorter: a page that passes must leave it, and a new problem on another page fails the tests.
 */
const both = ['en', 'uk']

const nameOrder = { languages: both, reason: 'The spoken name of an item does not contain its visible text in the same order.' }
const sameRegion = { languages: both, reason: 'Several examples on the page use the same region name.' }

export const knownPageProblems = {
  'agenda-list': nameOrder,
  'event-calendar': nameOrder,
  'resource-planner': nameOrder,
  timetable: nameOrder,
  'form-wizard': { languages: both, reason: 'The spoken name of a step leaves out its description.' },
  'consent-field': { languages: both, reason: 'The spoken name of the checkbox leaves out the version and the checksum.' },
  'code-field': { languages: both, reason: 'The list shows “3:14”, the spoken name says “line 3, column 14”.' },
  'text-editor': { languages: both, reason: 'The buttons show “1.”, and in Ukrainian also “B” and “I”, which are not in their names.' },
  'markdown-editor': { languages: both, reason: 'The same button names as in TextEditor, and the preview of the example has an h1 of its own.' },
  'repeat-rule': { languages: ['uk'], reason: 'The weekday buttons show “пн” and are spoken as “понеділок”.' },
  'seat-map': { languages: both, reason: 'The button shows “100%” and is spoken as “Reset zoom”. Examples also share a region name.' },
  'activity-feed': sameRegion,
  'comment-thread': sameRegion,
  'comparison-table': sameRegion,
  'flow-diagram': sameRegion,
  'org-chart': sameRegion,
  'pivot-table': sameRegion,
  'table-of-contents': { languages: both, reason: 'Several examples on the page use the same navigation name.' },
  locale: { languages: ['uk'], reason: 'Several examples on the page use the same navigation name.' },
  'page-header': { languages: both, reason: 'Every example has an h1, and the examples use the same navigation name.' },
  'error-page': { languages: both, reason: 'Every example has an h1.' },
  'app-frame': { languages: both, reason: 'Every example has a main region inside the main region of the page.' },
  'help-panel': { languages: both, reason: 'The examples have side regions without a name.' },
}
