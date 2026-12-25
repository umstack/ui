import type { PaginationControl } from '@umstack/core'
import { focusAfterUpdate, formatDate, formatNumber, nextLevel, type ScreenProps } from '../screen'
import { button, mountScreenFrame, node, onDetail, setAttributes, table } from '../web-screen'
import { courseColors, filterList, listCount, listPageLabel, listTexts, loadList, startList, visibleList, type CourseRow, type ListState } from './list'

const toOptions = (labels: Record<string, string>) => JSON.stringify(Object.entries(labels).map(([value, label]) => ({ value, label })))

/** Draws the screen into `host`. Returns a function that removes it. */
export function mountListScreen(host: HTMLElement, { locale = 'en', headingLevel = 1, load = loadList }: ScreenProps<CourseRow[]> = {}): () => void {
  const texts = listTexts[locale]
  const frame = mountScreenFrame(host, {
    ...texts,
    locale,
    headingLevel,
    load,
    content: data => {
      let list = startList(data)
      const search = node<HTMLElement & { value: string }>('um-search-input', { label: texts.search, 'clear-label': texts.clearSearch })
      const status = node('um-select', { label: texts.status, options: toOptions(texts.statuses), value: list.status })
      const format = node('um-select', { label: texts.format, options: toOptions(texts.formats), value: list.format })
      const results = node('div')
      const pages = node<HTMLElement & { getItemAriaLabel?: (value: PaginationControl['value'], page: number) => string }>('um-pagination', { label: texts.pages, 'show-controls': true })
      pages.getItemAriaLabel = listPageLabel(locale)
      const pageRow = node('div', {}, pages)

      const show = (next: ListState) => {
        list = next
        const { rows, pages: total } = visibleList(list)
        frame.setMessage(listCount(list, locale))
        results.replaceChildren(rows.length > 0
          ? table(texts.title, Object.values(texts.columns), rows.map(row => [
              row.name,
              row.teacher,
              node('um-chip', { size: 'sm', variant: 'flat', color: courseColors[row.status] }, texts.statuses[row.status]),
              texts.formats[row.format],
              formatDate(locale, row.starts),
              formatNumber(locale, row.students),
            ]))
          : node('um-empty-state', { title: texts.noMatchTitle, description: texts.noMatchText, 'heading-level': String(nextLevel(headingLevel)) },
              button(texts.clear, {}, clear)))
        pageRow.hidden = total <= 1
        setAttributes(pages, { total: String(total), page: String(list.page) })
      }
      const clear = () => {
        search.value = ''
        show(startList(list.rows))
        setAttributes(status, { value: list.status })
        setAttributes(format, { value: list.format })
        focusAfterUpdate(() => search, 'input')
      }
      onDetail<{ value: string }>(search, 'um-value-change', ({ value }) => show(filterList(list, { query: value })))
      onDetail<{ value: string }>(status, 'um-selection-change', ({ value }) => show(filterList(list, { status: value as ListState['status'] })))
      onDetail<{ value: string }>(format, 'um-selection-change', ({ value }) => show(filterList(list, { format: value as ListState['format'] })))
      onDetail<{ page: number }>(pages, 'um-change', ({ page }) => show({ ...list, page }))
      show(list)

      return [node('div', { class: 'screen-stack' },
        node('div', { class: 'screen-row screen-row-end' }, node('div', { class: 'screen-grow' }, search), status, format),
        results, pageRow)]
    },
  })
  return frame.remove
}
