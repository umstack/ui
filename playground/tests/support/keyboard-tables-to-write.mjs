/**
 * Components that were combined with the accessibility pages before anybody wrote their keyboard table. Their pages
 * say that the keys are not documented yet, and no check is published as passed. The list may only get shorter:
 * a new component needs a table, and a component with a table must leave the list.
 */
export const keyboardTablesToWrite = new Set([
  'settings-showcase', 'dashboard-showcase', 'data-workbench', 'month-picker', 'week-picker', 'duration-field',
  'working-hours', 'repeat-rule', 'image-cropper', 'camera-capture', 'voice-recorder', 'barcode-scanner',
  'image-annotator', 'text-editor', 'markdown-editor', 'code-field', 'form-wizard', 'histogram',
  'scatter-chart', 'gauge', 'funnel-chart', 'treemap', 'live-chart', 'interactive-chart', 'chart-zoom',
  'chart-export', 'relative-time', 'countdown', 'count-up', 'meter', 'status-dot', 'reaction-bar',
  'result-page', 'error-page', 'settings-list', 'watermark', 'org-chart', 'flow-diagram', 'comparison-table',
  'pivot-table', 'comment-thread', 'activity-feed', 'seat-map', 'json-viewer', 'log-viewer', 'code-block',
  'markdown-viewer', 'formula-viewer', 'expandable-text', 'event-calendar', 'timetable', 'agenda-list',
  'gantt-chart', 'resource-planner', 'app-frame', 'bottom-nav', 'tab-bar', 'table-of-contents', 'page-header',
  'account-switcher', 'navigation-progress', 'mega-menu', 'help-panel', 'notification-center', 'selection-bar',
  'unsaved-changes-bar', 'confirm-popover', 'swipe-actions', 'pull-to-refresh', 'shortcut-sheet',
  'connection-bar', 'session-warning', 'cookie-consent', 'tag-input', 'repeatable-rows', 'cascading-select',
  'password-field', 'choice-cards', 'survey-grid', 'rating', 'unit-field', 'ukrainian-name-field',
  'address-field', 'consent-field', 'slug-field',
  'testing-helpers', 'list-benchmark', 'country-picker', 'language-picker', 'time-zone-picker',
  'currency-picker', 'emoji-picker', 'mention-field', 'filter-builder', 'locale',
])
