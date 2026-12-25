import { downloadFile, focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
import { button, mountScreenFrame, node, onDetail, setAttributes, table } from '../web-screen'
import { auditCells, auditColumns, auditLogTexts, auditStatus, exportAuditLog, filterAuditLog, loadAuditLog, noteExport, severityColors, startAuditLog, visibleEvents, type AuditEvent, type AuditState } from './audit-log'

/** Draws the screen into `host`. Returns a function that removes it. */
export function mountAuditLogScreen(host: HTMLElement, { locale = 'en', headingLevel = 1, load = loadAuditLog }: ScreenProps<AuditEvent[]> = {}): () => void {
  const texts = auditLogTexts[locale]
  const severities = JSON.stringify(Object.entries(texts.severities).map(([value, label]) => ({ value, label })))
  const frame = mountScreenFrame(host, {
    ...texts,
    locale,
    headingLevel,
    load,
    content: data => {
      let log = startAuditLog(data)
      const search = node<HTMLElement & { value: string }>('um-search-input', { label: texts.search, 'clear-label': texts.clearSearch })
      const severity = node('um-select', { label: texts.severity, options: severities, value: log.severity })
      const results = node('div', { class: 'screen-stack' })

      const save = (format: 'csv' | 'json') => () => {
        downloadFile(exportAuditLog(log, format, locale))
        log = noteExport(log, locale)
        frame.setMessage(auditStatus(log, locale))
      }
      const show = (next: AuditState) => {
        log = next
        const events = visibleEvents(log)
        frame.setMessage(auditStatus(log, locale))
        if (events.length > 0) {
          results.replaceChildren(
            table(texts.title, auditColumns.map(column => texts.columns[column]), events.map(event => {
              const cells = auditCells(event, locale)
              return auditColumns.map(column => column === 'severity'
                ? node('um-chip', { size: 'sm', variant: 'flat', color: severityColors[event.severity] }, cells.severity)
                : cells[column])
            })),
            node('div', { class: 'screen-row' }, button(texts.csv, {}, save('csv')), button(texts.json, { variant: 'light' }, save('json'))))
        } else {
          results.replaceChildren(
            node('um-empty-state', { title: texts.noMatchTitle, description: texts.noMatchText, 'heading-level': String(nextLevel(headingLevel)) },
              button(texts.clear, {}, clear)))
        }
      }
      const clear = () => {
        search.value = ''
        show(startAuditLog(log.events))
        setAttributes(severity, { value: log.severity })
        focusAfterUpdate(() => search, 'input')
      }
      onDetail<{ value: string }>(search, 'um-value-change', ({ value }) => show(filterAuditLog(log, { query: value })))
      onDetail<{ value: string }>(severity, 'um-selection-change', ({ value }) => show(filterAuditLog(log, { severity: value })))
      show(log)

      return [node('div', { class: 'screen-stack' },
        node('div', { class: 'screen-row screen-row-end' }, node('div', { class: 'screen-grow' }, search), severity),
        results)]
    },
  })
  return frame.remove
}
