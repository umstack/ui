/** @jsxImportSource react */
import { useRef, useState } from 'react'
import { Button } from '@umstack/react/button'
import { Chip } from '@umstack/react/chip'
import { EmptyState } from '@umstack/react/empty-state'
import { Pagination } from '@umstack/react/pagination'
import { SearchInput } from '@umstack/react/search-input'
import { Select } from '@umstack/react/select'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/react/table'
import { ScreenFrame } from '../react-screen'
import { focusAfterUpdate, formatDate, formatNumber, nextLevel, type ScreenProps } from '../screen'
import { courseColors, filterList, listCount, listPageLabel, listTexts, loadList, startList, visibleList, type CourseRow, type ListState } from './list'

export function ListScreen({ locale = 'en', headingLevel = 1, load = loadList }: ScreenProps<CourseRow[]>) {
  const texts = listTexts[locale]
  const root = useRef<HTMLDivElement>(null)
  const [list, setList] = useState(() => startList())
  const { rows, pages } = visibleList(list)
  const clear = () => {
    setList(startList(list.rows))
    focusAfterUpdate(() => root.current, 'input')
  }

  return (
    <ScreenFrame {...texts} message={listCount(list, locale)} locale={locale} headingLevel={headingLevel} load={load} onData={data => setList(startList(data))}>
      <div ref={root} className="screen-stack">
        <div className="screen-row screen-row-end">
          <div className="screen-grow">
            <SearchInput label={texts.search} clearLabel={texts.clearSearch} value={list.query} onValueChange={query => setList(filterList(list, { query }))} />
          </div>
          <Select
            label={texts.status}
            options={Object.entries(texts.statuses).map(([value, label]) => ({ value, label }))}
            value={list.status}
            onSelectionChange={status => setList(filterList(list, { status: status as ListState['status'] }))}
          />
          <Select
            label={texts.format}
            options={Object.entries(texts.formats).map(([value, label]) => ({ value, label }))}
            value={list.format}
            onSelectionChange={format => setList(filterList(list, { format: format as ListState['format'] }))}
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
                  <TableCell><Chip size="sm" variant="flat" color={courseColors[row.status]}>{texts.statuses[row.status]}</Chip></TableCell>
                  <TableCell>{texts.formats[row.format]}</TableCell>
                  <TableCell>{formatDate(locale, row.starts)}</TableCell>
                  <TableCell>{formatNumber(locale, row.students)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState
            title={texts.noMatchTitle}
            description={texts.noMatchText}
            headingLevel={nextLevel(headingLevel)}
            action={<Button onClick={clear}>{texts.clear}</Button>}
          />
        )}
        {pages > 1 && (
          <Pagination
            total={pages}
            page={list.page}
            showControls
            label={texts.pages}
            getItemAriaLabel={listPageLabel(locale)}
            onPageChange={page => setList({ ...list, page })}
          />
        )}
      </div>
    </ScreenFrame>
  )
}
