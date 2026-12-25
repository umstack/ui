/** @jsxImportSource @solidjs/web */
import { createMemo, createSignal, For, Show } from 'solid-js'
import { Button } from '@umstack/solid/button'
import { Chip } from '@umstack/solid/chip'
import { EmptyState } from '@umstack/solid/empty-state'
import { Pagination } from '@umstack/solid/pagination'
import { SearchInput } from '@umstack/solid/search-input'
import { Select } from '@umstack/solid/select'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/solid/table'
import { ScreenFrame } from '../solid-screen'
import { focusAfterUpdate, formatDate, formatNumber, nextLevel, type ScreenProps } from '../screen'
import { courseColors, filterList, listCount, listPageLabel, listTexts, loadList, startList, visibleList, type CourseRow, type ListState } from './list'

export function ListScreen(props: ScreenProps<CourseRow[]>) {
  const locale = () => props.locale ?? 'en'
  const level = () => props.headingLevel ?? 1
  const texts = () => listTexts[locale()]
  let root: HTMLDivElement | undefined
  const [list, setList] = createSignal(startList())
  const visible = createMemo(() => visibleList(list()))
  const options = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }))
  const clear = () => {
    setList(startList(list().rows))
    focusAfterUpdate(() => root, 'input')
  }

  return (
    <ScreenFrame {...texts()} message={listCount(list(), locale())} locale={locale()} headingLevel={level()} load={props.load ?? loadList} onData={data => setList(startList(data))}>
      <div ref={root} class="screen-stack">
        <div class="screen-row screen-row-end">
          <div class="screen-grow">
            <SearchInput label={texts().search} clearLabel={texts().clearSearch} value={list().query} onValueChange={query => setList(filterList(list(), { query }))} />
          </div>
          <Select label={texts().status} options={options(texts().statuses)} value={list().status} onSelectionChange={status => setList(filterList(list(), { status: status as ListState['status'] }))} />
          <Select label={texts().format} options={options(texts().formats)} value={list().format} onSelectionChange={format => setList(filterList(list(), { format: format as ListState['format'] }))} />
        </div>
        <Show
          when={visible().rows.length > 0}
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
              <TableRow><For each={Object.values(texts().columns)}>{label => <TableColumn>{label}</TableColumn>}</For></TableRow>
            </TableHeader>
            <TableBody>
              <For each={visible().rows}>
                {row => (
                  <TableRow>
                    <TableCell>{row.name}</TableCell>
                    <TableCell>{row.teacher}</TableCell>
                    <TableCell><Chip size="sm" variant="flat" color={courseColors[row.status]}>{texts().statuses[row.status]}</Chip></TableCell>
                    <TableCell>{texts().formats[row.format]}</TableCell>
                    <TableCell>{formatDate(locale(), row.starts)}</TableCell>
                    <TableCell>{formatNumber(locale(), row.students)}</TableCell>
                  </TableRow>
                )}
              </For>
            </TableBody>
          </Table>
        </Show>
        <Show when={visible().pages > 1}>
          <Pagination
            total={visible().pages}
            page={list().page}
            showControls
            label={texts().pages}
            getItemAriaLabel={listPageLabel(locale())}
            onPageChange={page => setList({ ...list(), page })}
          />
        </Show>
      </div>
    </ScreenFrame>
  )
}
