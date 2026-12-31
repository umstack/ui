import { createRoot } from '@remix-run/component'
import { RichSelect } from '@umstack/remix/rich-select'
import { VirtualTable } from '@umstack/remix/virtual-table'
import { getContentLocale } from './i18n'
import { richSelectData, virtualTableData } from './rich-select-and-virtual-table-data'

export function mountRemixRichSelect(container: HTMLElement): () => void {
  const root = createRoot(container)
  const { label, description, placeholder, options } = richSelectData[getContentLocale()]
  root.render(<RichSelect label={label} description={description} placeholder={placeholder} options={options} searchable clearable />)
  return () => root.dispose()
}

export function mountRemixVirtualTable(container: HTMLElement): () => void {
  const root = createRoot(container)
  const { label, columns, rows } = virtualTableData(getContentLocale())
  root.render(<VirtualTable label={label} columns={columns} rows={rows} selectionMode="multiple" maxHeight={320} />)
  return () => root.dispose()
}
