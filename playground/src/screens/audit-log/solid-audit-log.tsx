/** @jsxImportSource @solidjs/web */
import { createSignal, For, Show } from 'solid-js'
import { Button } from '@umstack/solid/button'
import { Chip } from '@umstack/solid/chip'
import { EmptyState } from '@umstack/solid/empty-state'
import { SearchInput } from '@umstack/solid/search-input'
import { Select } from '@umstack/solid/select'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/solid/table'
import { ScreenFrame } from '../solid-screen'
import { downloadFile, focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
import { auditCells, auditColumns, auditLogTexts, auditStatus, exportAuditLog, filterAuditLog, loadAuditLog, noteExport, severityColors, startAuditLog, visibleEvents, type AuditEvent } from './audit-log'

export function AuditLogScreen(props: ScreenProps<AuditEvent[]>) {
  const locale = () => props.locale ?? 'en'
  const level = () => props.headingLevel ?? 1
  const texts = () => auditLogTexts[locale()]
  let root: HTMLDivElement | undefined
  const [log, setLog] = createSignal(startAuditLog())
  const events = () => visibleEvents(log())
  const save = (format: 'csv' | 'json') => {
    downloadFile(exportAuditLog(log(), format, locale()))
    setLog(noteExport(log(), locale()))
  }
  const clear = () => {
    setLog(startAuditLog(log().events))
    focusAfterUpdate(() => root, 'input')
  }

  return (
    <ScreenFrame {...texts()} message={auditStatus(log(), locale())} locale={locale()} headingLevel={level()} load={props.load ?? loadAuditLog} onData={data => setLog(startAuditLog(data))}>
      <div ref={root} class="screen-stack">
        <div class="screen-row screen-row-end">
          <div class="screen-grow">
            <SearchInput label={texts().search} clearLabel={texts().clearSearch} value={log().query} onValueChange={query => setLog(filterAuditLog(log(), { query }))} />
          </div>
          <Select
            label={texts().severity}
            options={Object.entries(texts().severities).map(([value, label]) => ({ value, label }))}
            value={log().severity}
            onSelectionChange={severity => setLog(filterAuditLog(log(), { severity }))}
          />
        </div>
        <Show
          when={events().length > 0}
          fallback={(
            <EmptyState
              title={texts().noMatchTitle}
              description={texts().noMatchText}
              headingLevel={nextLevel(level())}
              action={<Button onClick={clear}>{texts().clear}</Button>}
            />
          )}
        >
          <Table aria-label={texts().title}>
            <TableHeader>
              <TableRow><For each={auditColumns}>{column => <TableColumn>{texts().columns[column]}</TableColumn>}</For></TableRow>
            </TableHeader>
            <TableBody>
              <For each={events()}>
                {event => (
                  <TableRow>
                    <For each={auditColumns}>
                      {column => (
                        <TableCell>
                          <Show when={column === 'severity'} fallback={auditCells(event, locale())[column]}>
                            <Chip size="sm" variant="flat" color={severityColors[event.severity]}>{texts().severities[event.severity]}</Chip>
                          </Show>
                        </TableCell>
                      )}
                    </For>
                  </TableRow>
                )}
              </For>
            </TableBody>
          </Table>
          <div class="screen-row">
            <Button onClick={() => save('csv')}>{texts().csv}</Button>
            <Button variant="light" onClick={() => save('json')}>{texts().json}</Button>
          </div>
        </Show>
      </div>
    </ScreenFrame>
  )
}
