/** @jsxImportSource @remix-run/component */
import { on, ref, type Handle } from '@remix-run/component'
import { Button } from '@umstack/remix/button'
import { Chip } from '@umstack/remix/chip'
import { EmptyState } from '@umstack/remix/empty-state'
import { SearchInput } from '@umstack/remix/search-input'
import { Select } from '@umstack/remix/select'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/remix/table'
import { ScreenFrame } from '../remix-screen'
import { downloadFile, focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
import { auditCells, auditColumns, auditLogTexts, auditStatus, exportAuditLog, filterAuditLog, loadAuditLog, noteExport, severityColors, startAuditLog, visibleEvents, type AuditEvent, type AuditState } from './audit-log'

export function AuditLogScreen(handle: Handle<ScreenProps<AuditEvent[]>>) {
  let root: HTMLElement | undefined
  let log = startAuditLog()
  const setLog = (next: AuditState) => {
    log = next
    void handle.update()
  }

  return () => {
    const { locale = 'en', headingLevel = 1, load = loadAuditLog } = handle.props
    const texts = auditLogTexts[locale]
    const events = visibleEvents(log)
    const save = (format: 'csv' | 'json') => on<HTMLElement, 'click'>('click', () => {
      downloadFile(exportAuditLog(log, format, locale))
      setLog(noteExport(log, locale))
    })
    return (
      <ScreenFrame {...texts} message={auditStatus(log, locale)} locale={locale} headingLevel={headingLevel} load={load} onData={(data: AuditEvent[]) => setLog(startAuditLog(data))}>
        <div class="screen-stack" mix={ref((node: HTMLElement) => { root = node })}>
          <div class="screen-row screen-row-end">
            <div class="screen-grow">
              <SearchInput setup={{ labelPlacement: 'outside' }} label={texts.search} clearLabel={texts.clearSearch} value={log.query} onValueChange={(query: string) => setLog(filterAuditLog(log, { query }))} />
            </div>
            <Select
              setup={{ labelPlacement: 'outside' }}
              label={texts.severity}
              options={Object.entries(texts.severities).map(([value, label]) => ({ value, label }))}
              value={log.severity}
              onSelectionChange={(severity: string) => setLog(filterAuditLog(log, { severity }))}
            />
          </div>
          {events.length > 0 ? (
            <div class="screen-stack">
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
                              ? <Chip setup={{ size: 'sm', variant: 'flat', color: severityColors[event.severity] }}>{cells.severity}</Chip>
                              : cells[column]}
                          </TableCell>
                        ))}
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
              <div class="screen-row">
                <Button mix={save('csv')}>{texts.csv}</Button>
                <Button setup={{ variant: 'light' }} mix={save('json')}>{texts.json}</Button>
              </div>
            </div>
          ) : (
            <EmptyState
              setup={{ headingLevel: nextLevel(headingLevel) }}
              title={texts.noMatchTitle}
              description={texts.noMatchText}
              action={(
                <Button
                  mix={on('click', () => {
                    setLog(startAuditLog(log.events))
                    focusAfterUpdate(() => root, 'input')
                  })}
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
}
