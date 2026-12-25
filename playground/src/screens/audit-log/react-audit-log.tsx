/** @jsxImportSource react */
import { useRef, useState } from 'react'
import { Button } from '@umstack/react/button'
import { Chip } from '@umstack/react/chip'
import { EmptyState } from '@umstack/react/empty-state'
import { SearchInput } from '@umstack/react/search-input'
import { Select } from '@umstack/react/select'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/react/table'
import { ScreenFrame } from '../react-screen'
import { downloadFile, focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
import { auditCells, auditColumns, auditLogTexts, auditStatus, exportAuditLog, filterAuditLog, loadAuditLog, noteExport, severityColors, startAuditLog, visibleEvents, type AuditEvent } from './audit-log'

export function AuditLogScreen({ locale = 'en', headingLevel = 1, load = loadAuditLog }: ScreenProps<AuditEvent[]>) {
  const texts = auditLogTexts[locale]
  const root = useRef<HTMLDivElement>(null)
  const [log, setLog] = useState(() => startAuditLog())
  const events = visibleEvents(log)
  const save = (format: 'csv' | 'json') => {
    downloadFile(exportAuditLog(log, format, locale))
    setLog(noteExport(log, locale))
  }

  return (
    <ScreenFrame {...texts} message={auditStatus(log, locale)} locale={locale} headingLevel={headingLevel} load={load} onData={data => setLog(startAuditLog(data))}>
      <div ref={root} className="screen-stack">
        <div className="screen-row screen-row-end">
          <div className="screen-grow">
            <SearchInput label={texts.search} clearLabel={texts.clearSearch} value={log.query} onValueChange={query => setLog(filterAuditLog(log, { query }))} />
          </div>
          <Select
            label={texts.severity}
            options={Object.entries(texts.severities).map(([value, label]) => ({ value, label }))}
            value={log.severity}
            onSelectionChange={severity => setLog(filterAuditLog(log, { severity }))}
          />
        </div>
        {events.length > 0 ? (
          <>
            <Table aria-label={texts.title}>
              <TableHeader>
                <TableRow>{auditColumns.map(column => <TableColumn key={column}>{texts.columns[column]}</TableColumn>)}</TableRow>
              </TableHeader>
              <TableBody>
                {events.map(event => {
                  const cells = auditCells(event, locale)
                  return (
                    <TableRow key={event.id}>
                      {auditColumns.map(column => (
                        <TableCell key={column}>
                          {column === 'severity'
                            ? <Chip size="sm" variant="flat" color={severityColors[event.severity]}>{cells.severity}</Chip>
                            : cells[column]}
                        </TableCell>
                      ))}
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
            <div className="screen-row">
              <Button onClick={() => save('csv')}>{texts.csv}</Button>
              <Button variant="light" onClick={() => save('json')}>{texts.json}</Button>
            </div>
          </>
        ) : (
          <EmptyState
            title={texts.noMatchTitle}
            description={texts.noMatchText}
            headingLevel={nextLevel(headingLevel)}
            action={(
              <Button
                onClick={() => {
                  setLog(startAuditLog(log.events))
                  focusAfterUpdate(() => root.current, 'input')
                }}
              >
                {texts.clear}
              </Button>
            )}
          />
        )}
      </div>
    </ScreenFrame>
  )
}
