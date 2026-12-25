/** @jsxImportSource @remix-run/component */
import { on, ref, type Handle } from '@remix-run/component'
import { Button } from '@umstack/remix/button'
import { Chip } from '@umstack/remix/chip'
import { EmptyState } from '@umstack/remix/empty-state'
import { Pagination } from '@umstack/remix/pagination'
import { SearchInput } from '@umstack/remix/search-input'
import { Select } from '@umstack/remix/select'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/remix/table'
import { ScreenFrame } from '../remix-screen'
import { focusAfterUpdate, formatDate, formatNumber, nextLevel, type ScreenProps } from '../screen'
import { courseColors, filterList, listCount, listPageLabel, listTexts, loadList, startList, visibleList, type CourseRow, type ListState } from './list'

export function ListScreen(handle: Handle<ScreenProps<CourseRow[]>>) {
  let root: HTMLElement | undefined
  let list = startList()
  const setList = (next: ListState) => {
    list = next
    void handle.update()
  }
  const clear = () => {
    setList(startList(list.rows))
    focusAfterUpdate(() => root, 'input')
  }

  return () => {
    const { locale = 'en', headingLevel = 1, load = loadList } = handle.props
    const texts = listTexts[locale]
    const { rows, pages } = visibleList(list)
    return (
      <ScreenFrame {...texts} message={listCount(list, locale)} locale={locale} headingLevel={headingLevel} load={load} onData={(data: CourseRow[]) => setList(startList(data))}>
        <div class="screen-stack" mix={ref((node: HTMLElement) => { root = node })}>
          <div class="screen-row screen-row-end">
            <div class="screen-grow">
              <SearchInput setup={{ labelPlacement: 'outside' }} label={texts.search} clearLabel={texts.clearSearch} value={list.query} onValueChange={(query: string) => setList(filterList(list, { query }))} />
            </div>
            <Select
              setup={{ labelPlacement: 'outside' }}
              label={texts.status}
              options={Object.entries(texts.statuses).map(([value, label]) => ({ value, label }))}
              value={list.status}
              onSelectionChange={(status: string) => setList(filterList(list, { status: status as ListState['status'] }))}
            />
            <Select
              setup={{ labelPlacement: 'outside' }}
              label={texts.format}
              options={Object.entries(texts.formats).map(([value, label]) => ({ value, label }))}
              value={list.format}
              onSelectionChange={(format: string) => setList(filterList(list, { format: format as ListState['format'] }))}
            />
          </div>
          {rows.length > 0 ? (
            <Table aria-label={texts.title}>
              <TableHeader>
                <TableRow>{Object.entries(texts.columns).map(([key, label]) => <TableColumn key={key}>{label}</TableColumn>)}</TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(row => (
                  <TableRow key={row.id}>
                    <TableCell>{row.name}</TableCell>
                    <TableCell>{row.teacher}</TableCell>
                    <TableCell><Chip setup={{ size: 'sm', variant: 'flat', color: courseColors[row.status] }}>{texts.statuses[row.status]}</Chip></TableCell>
                    <TableCell>{texts.formats[row.format]}</TableCell>
                    <TableCell>{formatDate(locale, row.starts)}</TableCell>
                    <TableCell>{formatNumber(locale, row.students)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyState
              setup={{ headingLevel: nextLevel(headingLevel) }}
              title={texts.noMatchTitle}
              description={texts.noMatchText}
              action={<Button mix={on('click', clear)}>{texts.clear}</Button>}
            />
          )}
          {pages > 1 ? (
            <Pagination
              total={pages}
              page={list.page}
              showControls
              label={texts.pages}
              getItemAriaLabel={listPageLabel(locale)}
              onPageChange={(page: number) => setList({ ...list, page })}
            />
          ) : null}
        </div>
      </ScreenFrame>
    )
  }
}
